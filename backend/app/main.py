"""FastAPI application entrypoint for BriefReady."""

from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from .config import Settings, get_settings
from .gemini_service import (
    AIResponseValidationError,
    AIServiceError,
    ConfigurationError,
    GeminiAnalysisService,
    RateLimitError,
    ServiceUnavailableError,
)
from .schemas import (
    AnalyseRequest,
    AnalysisResponse,
    GenerateBriefRequest,
    HealthResponse,
)

app = FastAPI(
    title="BriefReady API",
    description="AI-powered project requirement clarification and brief generation backend.",
    version="1.0.0",
)

_settings = get_settings()

app.add_middleware(
    CORSMiddleware,
    allow_origins=_settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    """Return clean, readable validation messages instead of raw Pydantic error arrays."""
    errors = exc.errors()
    messages = []
    for err in errors:
        msg = err.get("msg", "Invalid input")
        if msg.startswith("Value error, "):
            msg = msg[len("Value error, ") :]
        messages.append(msg)
    return JSONResponse(
        status_code=422,
        content={"detail": "; ".join(messages) or "Invalid request payload."},
    )


def get_ai_service(settings: Settings = Depends(get_settings)) -> GeminiAnalysisService:
    return GeminiAnalysisService(settings)


@app.get("/api/health", response_model=HealthResponse)
def health_check(settings: Settings = Depends(get_settings)) -> HealthResponse:
    """Return backend health and Gemini configuration status (never returns API keys)."""
    configured = settings.is_gemini_configured
    return HealthResponse(
        status="ok" if configured else "configuration_error",
        gemini_configured=configured,
        gemini_model=settings.gemini_model,
        max_input_length=settings.max_input_length,
        message=(
            "Backend is healthy and Gemini API is configured."
            if configured
            else "Backend configuration error: GEMINI_API_KEY is missing or unconfigured."
        ),
    )


@app.post("/api/analyse", response_model=AnalysisResponse)
def analyse_project_request(
    payload: AnalyseRequest,
    settings: Settings = Depends(get_settings),
    service: GeminiAnalysisService = Depends(get_ai_service),
) -> AnalysisResponse:
    """Analyse an informal project request using Gemini and return structured findings."""
    if len(payload.project_request) > settings.max_input_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Project request exceeds the maximum length of {settings.max_input_length} characters "
                f"(received {len(payload.project_request)})."
            ),
        )

    try:
        return service.analyse_request(payload.project_request)
    except ConfigurationError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except ServiceUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except RateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except AIResponseValidationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    except AIServiceError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc


@app.post("/api/generate-brief", response_model=AnalysisResponse)
def generate_updated_brief(
    payload: GenerateBriefRequest,
    settings: Settings = Depends(get_settings),
    service: GeminiAnalysisService = Depends(get_ai_service),
) -> AnalysisResponse:
    """Update the requirement analysis with client answers and regenerate the project brief."""
    if len(payload.original_request) > settings.max_input_length:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Original request exceeds {settings.max_input_length} characters.",
        )

    try:
        return service.generate_updated_brief(
            original_request=payload.original_request,
            previous_analysis=payload.previous_analysis,
            client_answers=payload.client_answers,
        )
    except ConfigurationError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except ServiceUnavailableError as exc:
        raise HTTPException(status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)) from exc
    except RateLimitError as exc:
        raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(exc)) from exc
    except AIResponseValidationError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc
    except AIServiceError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(exc)) from exc


# Optional single-service deployment: serve built React frontend if dist exists
_FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if _FRONTEND_DIST.is_dir():
    assets_dir = _FRONTEND_DIST / "assets"
    if assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    def serve_spa(full_path: str):
        if full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found.")
        candidate = _FRONTEND_DIST / full_path
        if full_path and candidate.is_file():
            return FileResponse(str(candidate))
        return FileResponse(str(_FRONTEND_DIST / "index.html"))
