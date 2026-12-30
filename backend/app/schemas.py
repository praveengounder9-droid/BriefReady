"""Pydantic schemas for request validation, AI structured output, and API responses."""

from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


FIOType = Literal["FACT", "INFERENCE", "OPINION"]
RequirementStatus = Literal["CONFIRMED", "UNCLEAR", "MISSING"]
LevelType = Literal["High", "Medium", "Low"]


class AtomicClaim(BaseModel):
    """Single standalone requirement or decision extracted from the request."""

    id: str = Field(..., min_length=1)
    claim: str = Field(..., min_length=1)
    supporting_quotation: str = Field(default="")
    source: Literal["original_request", "client_answer", "none"] = "original_request"
    fio_classification: FIOType
    status: RequirementStatus
    explanation: str = Field(..., min_length=1)
    quote_verified: bool = False


class ConfirmedDecision(BaseModel):
    """Explicitly stated or client-verified requirement."""

    id: str = Field(..., min_length=1)
    requirement: str = Field(..., min_length=1)
    supporting_quotation: str = Field(..., min_length=1)
    fio_classification: FIOType = "FACT"
    explanation: str = Field(..., min_length=1)
    source: str = "original_request"


class UnclearItem(BaseModel):
    """Ambiguous, subjective, or contradictory statement requiring clarification."""

    id: str = Field(..., min_length=1)
    original_wording: str = Field(..., min_length=1)
    interpretation_or_uncertainty: str = Field(..., min_length=1)
    reason_needs_clarification: str = Field(..., min_length=1)
    suggested_clarification: str = Field(..., min_length=1)
    fio_classification: FIOType = "OPINION"


class MissingDecision(BaseModel):
    """Important project decision omitted from the request."""

    id: str = Field(..., min_length=1)
    dimension: str = Field(..., min_length=1)
    why_it_matters: str = Field(..., min_length=1)
    suggested_question: str = Field(..., min_length=1)
    supporting_info_note: str = (
        "No supporting information was provided in the original request."
    )


class KnownUnknownRow(BaseModel):
    """Single row of the Knowns vs. Unknowns Matrix."""

    dimension: str = Field(..., min_length=1)
    relevant: bool = True
    known_information: str = Field(..., min_length=1)
    unknown_information: str = Field(..., min_length=1)


class AssumptionItem(BaseModel):
    """Assumption grounded in the request, rated by impact and uncertainty."""

    id: str = Field(..., min_length=1)
    assumption: str = Field(..., min_length=1)
    basis_quotation: str = Field(default="")
    impact: LevelType
    uncertainty: LevelType
    priority: LevelType
    reason_needs_confirmation: str = Field(..., min_length=1)


class QuestionnaireItem(BaseModel):
    """Prioritised clarification question for the client."""

    id: str = Field(..., min_length=1)
    question: str = Field(..., min_length=1)
    related_requirement: str = Field(..., min_length=1)
    priority: LevelType
    answer: str = ""
    status: Literal["pending", "answered", "resolved"] = "pending"


class DeliverableItem(BaseModel):
    """Checklist deliverable item separated into confirmed vs pending."""

    id: str = Field(..., min_length=1)
    text: str = Field(..., min_length=1)
    completed: bool = False
    category: Literal["confirmed", "pending"]
    supporting_quotation: Optional[str] = None
    user_modified: bool = False


class ProjectBrief(BaseModel):
    """Structured 10-section project brief."""

    project_overview: str = Field(default="To be confirmed")
    project_objectives: str = Field(default="To be confirmed")
    scope_of_work: str = Field(default="To be confirmed")
    functional_requirements: str = Field(default="To be confirmed")
    design_and_content_requirements: str = Field(default="To be confirmed")
    deliverables: str = Field(default="To be confirmed")
    responsibilities: str = Field(default="To be confirmed")
    timeline_and_milestones: str = Field(default="To be confirmed")
    acceptance_criteria: str = Field(default="To be confirmed")
    pending_decisions: str = Field(default="To be confirmed")


class AnalysisOverview(BaseModel):
    """Summary counts for the analysis overview cards."""

    confirmed_count: int = 0
    unclear_count: int = 0
    missing_count: int = 0
    total_claims_count: int = 0


class InternalCategories(BaseModel):
    """Internal two-bucket grouping: Confirmed Decisions vs. Questionable Facts."""

    confirmed_decisions: List[str] = Field(default_factory=list)
    questionable_facts: List[str] = Field(default_factory=list)


class AnalysisResponse(BaseModel):
    """Full structured analysis, questionnaire, checklist, and draft brief."""

    original_request: str
    overview: AnalysisOverview
    internal_categories: InternalCategories
    atomic_claims: List[AtomicClaim] = Field(default_factory=list)
    confirmed_decisions: List[ConfirmedDecision] = Field(default_factory=list)
    unclear_information: List[UnclearItem] = Field(default_factory=list)
    missing_decisions: List[MissingDecision] = Field(default_factory=list)
    knowns_unknowns_matrix: List[KnownUnknownRow] = Field(default_factory=list)
    assumptions: List[AssumptionItem] = Field(default_factory=list)
    questionnaire: List[QuestionnaireItem] = Field(default_factory=list)
    confirmed_deliverables: List[DeliverableItem] = Field(default_factory=list)
    pending_deliverables: List[DeliverableItem] = Field(default_factory=list)
    project_brief: ProjectBrief
    model_used: str = ""
    resolution_notes: List[str] = Field(default_factory=list)


class AnalyseRequest(BaseModel):
    """Input payload for POST /api/analyse."""

    project_request: str = Field(..., description="Raw informal project request text.")

    @field_validator("project_request")
    @classmethod
    def validate_non_empty(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Please paste a project request before analysing.")
        return cleaned


class ClientAnswer(BaseModel):
    """Single answered or unanswered question submitted for brief regeneration."""

    question_id: str
    question: str
    related_requirement: str = ""
    priority: LevelType = "Medium"
    answer: str = ""


class GenerateBriefRequest(BaseModel):
    """Input payload for POST /api/generate-brief."""

    original_request: str
    previous_analysis: AnalysisResponse
    client_answers: List[ClientAnswer] = Field(default_factory=list)

    @field_validator("original_request")
    @classmethod
    def validate_original(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Original project request cannot be empty.")
        return cleaned


class HealthResponse(BaseModel):
    """Backend health and configuration status (never exposes secrets)."""

    status: Literal["ok", "configuration_error"]
    gemini_configured: bool
    gemini_model: str
    max_input_length: int
    message: str
