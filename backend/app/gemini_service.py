"""Google GenAI SDK wrapper with structured JSON validation, retries, and clear errors."""

import json
import re
import time
from typing import List, Optional, Type, TypeVar

from google import genai
from google.genai import errors as genai_errors
from google.genai import types
from pydantic import BaseModel, ValidationError

from .config import Settings
from .prompts import (
    ANALYSIS_SYSTEM_PROMPT,
    UPDATE_SYSTEM_PROMPT,
    build_analysis_user_prompt,
    build_update_user_prompt,
)
from .schemas import AnalysisResponse, ClientAnswer
from .validator import validate_and_ground_analysis

T = TypeVar("T", bound=BaseModel)


class ConfigurationError(Exception):
    """Raised when GEMINI_API_KEY or configuration is missing/invalid."""


class RateLimitError(Exception):
    """Raised when Gemini API rate limit is exceeded."""


class ServiceUnavailableError(Exception):
    """Raised when Gemini API is temporarily unavailable or overloaded."""


class AIServiceError(Exception):
    """Raised when Gemini API fails due to network or upstream service errors."""


class AIResponseValidationError(Exception):
    """Raised when Gemini returns invalid JSON or schema-violating output."""


def _extract_json_text(raw_text: str) -> str:
    """Strip markdown code fences if present and isolate the JSON object."""
    text = (raw_text or "").strip()
    fence_match = re.search(r"```(?:json)?\s*([\s\S]*?)```", text, flags=re.IGNORECASE)
    if fence_match:
        text = fence_match.group(1).strip()

    first_brace = text.find("{")
    last_brace = text.rfind("}")
    if first_brace != -1 and last_brace != -1 and last_brace > first_brace:
        return text[first_brace : last_brace + 1]
    return text


def _classify_genai_error(exc: Exception) -> Exception:
    """Map google-genai SDK or network exceptions to clear user-facing exceptions."""
    message = str(exc)
    lower = message.lower()

    if isinstance(exc, genai_errors.APIError):
        code = getattr(exc, "code", None)
        if code == 429 or "429" in lower or "quota" in lower or "rate" in lower:
            return RateLimitError(
                "Gemini API rate limit reached. Please wait a few seconds and try again."
            )
        if code in (401, 403) or "api key" in lower or "permission" in lower or "unauthorized" in lower:
            return ConfigurationError(
                "Gemini API authentication failed. Please check that GEMINI_API_KEY is valid."
            )
        if code == 404 or "not found" in lower:
            return ConfigurationError(
                f"Configured Gemini model was not found. Check GEMINI_MODEL. ({message})"
            )
        if code == 503 or "unavailable" in lower or "high demand" in lower or "overloaded" in lower:
            return ServiceUnavailableError(
                "The Gemini AI service is temporarily experiencing high demand. Please wait a few seconds and try again."
            )
        return AIServiceError(f"Gemini API error (status {code}): {message}")

    if "timeout" in lower or "timed out" in lower or "connection" in lower or "dns" in lower:
        return AIServiceError(
            "Unable to reach the Gemini API due to a network error or timeout. Please try again."
        )

    return AIServiceError(f"Unexpected AI service error: {message}")


class GeminiAnalysisService:
    """Coordinates Gemini API calls for initial analysis and brief regeneration."""

    def __init__(self, settings: Settings):
        self.settings = settings

    def _get_client(self) -> genai.Client:
        if not self.settings.is_gemini_configured:
            raise ConfigurationError(
                "Backend configuration error: GEMINI_API_KEY is missing or still set to a placeholder. "
                "Configure GEMINI_API_KEY in the backend environment before analysing requests."
            )
        return genai.Client(
            api_key=self.settings.gemini_api_key.strip(),
            http_options=types.HttpOptions(timeout=50_000),
        )

    def _generate_structured(
        self,
        system_prompt: str,
        user_prompt: str,
        schema_cls: Type[T],
        max_json_attempts: int = 3,
    ) -> T:
        client = self._get_client()
        last_parse_error: Optional[Exception] = None

        for attempt in range(1, max_json_attempts + 1):
            prompt_for_attempt = user_prompt
            if attempt > 1 and last_parse_error is not None:
                prompt_for_attempt = (
                    f"{user_prompt}\n\n"
                    f"PREVIOUS ATTEMPT FAILED JSON/SCHEMA VALIDATION WITH ERROR:\n{last_parse_error}\n"
                    "Return ONLY a single valid JSON object matching the exact schema."
                )

            try:
                response = client.models.generate_content(
                    model=self.settings.gemini_model,
                    contents=prompt_for_attempt,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=0.1,
                        response_mime_type="application/json",
                        response_schema=schema_cls,
                    ),
                )
            except genai_errors.APIError as exc:
                mapped = _classify_genai_error(exc)
                code = getattr(exc, "code", None)
                msg_lower = str(exc).lower()
                is_daily_quota = "perday" in msg_lower or "per_day" in msg_lower or "free_tier_requests" in msg_lower
                # Retry only on transient 500/503 or short-term rate limits (not daily quota exhaustion)
                if attempt < max_json_attempts and (code in (500, 503) or (code == 429 and not is_daily_quota)):
                    time.sleep(1.5 * attempt)
                    continue
                raise mapped from exc
            except Exception as exc:
                raise _classify_genai_error(exc) from exc

            raw_text = getattr(response, "text", None) or ""
            if not raw_text.strip():
                last_parse_error = ValueError("Empty response received from Gemini.")
                continue

            try:
                json_text = _extract_json_text(raw_text)
                parsed_dict = json.loads(json_text)
                return schema_cls.model_validate(parsed_dict)
            except (json.JSONDecodeError, ValidationError, ValueError) as exc:
                last_parse_error = exc
                continue

        raise AIResponseValidationError(
            f"The AI returned an invalid structured response after {max_json_attempts} attempts: {last_parse_error}"
        )

    def analyse_request(self, project_request: str) -> AnalysisResponse:
        """Run full atomic claim extraction, FIO, matrix, assumptions, questionnaire, checklist, and draft brief."""
        user_prompt = build_analysis_user_prompt(project_request)
        raw_result = self._generate_structured(
            system_prompt=ANALYSIS_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            schema_cls=AnalysisResponse,
        )
        return validate_and_ground_analysis(
            raw=raw_result,
            original_request=project_request,
            model_used=self.settings.gemini_model,
        )

    def generate_updated_brief(
        self,
        original_request: str,
        previous_analysis: AnalysisResponse,
        client_answers: List[ClientAnswer],
    ) -> AnalysisResponse:
        """Re-evaluate analysis with client answers and regenerate the project brief."""
        user_prompt = build_update_user_prompt(
            original_request=original_request,
            previous_analysis=previous_analysis,
            client_answers=client_answers,
        )
        raw_result = self._generate_structured(
            system_prompt=UPDATE_SYSTEM_PROMPT,
            user_prompt=user_prompt,
            schema_cls=AnalysisResponse,
        )
        return validate_and_ground_analysis(
            raw=raw_result,
            original_request=original_request,
            model_used=self.settings.gemini_model,
            client_answers=client_answers,
        )
