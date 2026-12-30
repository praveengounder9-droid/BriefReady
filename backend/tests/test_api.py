"""Backend unit and endpoint validation tests for BriefReady."""

from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.config import Settings, get_settings
from app.main import app, get_ai_service
from app.schemas import (
    AnalysisOverview,
    AnalysisResponse,
    AssumptionItem,
    AtomicClaim,
    ConfirmedDecision,
    DeliverableItem,
    InternalCategories,
    KnownUnknownRow,
    MissingDecision,
    ProjectBrief,
    QuestionnaireItem,
    UnclearItem,
)
from app.validator import find_verbatim_quote, validate_and_ground_analysis


def _sample_raw_response(original: str) -> AnalysisResponse:
    return AnalysisResponse(
        original_request=original,
        overview=AnalysisOverview(),
        internal_categories=InternalCategories(),
        atomic_claims=[
            AtomicClaim(
                id="CLM-01",
                claim="A website is required.",
                supporting_quotation="Build a modern website quickly.",
                source="original_request",
                fio_classification="FACT",
                status="CONFIRMED",
                explanation="Explicitly requested.",
            ),
            AtomicClaim(
                id="CLM-02",
                claim="Modern design style is preferred.",
                supporting_quotation="modern",
                source="original_request",
                fio_classification="OPINION",
                status="CONFIRMED",  # Deliberately wrong to test deterministic downgrade!
                explanation="Subjective aesthetic word.",
            ),
            AtomicClaim(
                id="CLM-03",
                claim="Payment gateway is needed.",
                supporting_quotation="not in text",
                source="original_request",
                fio_classification="FACT",
                status="CONFIRMED",  # Ungrounded quote to test deterministic downgrade!
                explanation="Hallucinated requirement.",
            ),
        ],
        confirmed_decisions=[
            ConfirmedDecision(
                id="CNF-01",
                requirement="Build a website",
                supporting_quotation="Build a modern website",
                fio_classification="FACT",
                explanation="Explicitly requested.",
            ),
            ConfirmedDecision(
                id="CNF-02",
                requirement="Use React",
                supporting_quotation="invented quote",
                fio_classification="FACT",
                explanation="Not in original text.",
            ),
        ],
        unclear_information=[
            UnclearItem(
                id="UNC-01",
                original_wording="modern",
                interpretation_or_uncertainty="Visual style is undefined.",
                reason_needs_clarification="Different clients interpret modern differently.",
                suggested_clarification="Share 2-3 reference websites.",
                fio_classification="OPINION",
            )
        ],
        missing_decisions=[
            MissingDecision(
                id="MIS-01",
                dimension="Deadline and milestones",
                why_it_matters="'Quickly' is not a measurable schedule.",
                suggested_question="What is the exact target launch date?",
            )
        ],
        knowns_unknowns_matrix=[
            KnownUnknownRow(
                dimension="Project objective",
                relevant=True,
                known_information="Build a website.",
                unknown_information="Business goals and target audience.",
            )
        ],
        assumptions=[
            AssumptionItem(
                id="ASM-01",
                assumption="The client expects a multi-page marketing site.",
                basis_quotation="website",
                impact="High",
                uncertainty="High",
                priority="High",
                reason_needs_confirmation="Page count directly affects scope.",
            )
        ],
        questionnaire=[
            QuestionnaireItem(
                id="Q-01",
                question="What is the expected delivery date?",
                related_requirement="Deadline and milestones",
                priority="High",
            )
        ],
        confirmed_deliverables=[
            DeliverableItem(
                id="DEL-C01",
                text="Completed website",
                category="confirmed",
                supporting_quotation="website",
            ),
            DeliverableItem(
                id="DEL-C02",
                text="SEO dashboard",
                category="confirmed",
                supporting_quotation="hallucinated deliverable",
            ),
        ],
        pending_deliverables=[],
        project_brief=ProjectBrief(
            project_overview="Build a website (details to be confirmed).",
            timeline_and_milestones="",
        ),
    )


def test_verbatim_quote_matcher():
    text = "Create an e-commerce website with product listings, shopping cart and online payment."
    ok, matched = find_verbatim_quote("Product Listings, shopping cart", text)
    assert ok is True
    assert matched == "product listings, shopping cart"

    ok_missing, _ = find_verbatim_quote("mobile app", text)
    assert ok_missing is False


def test_validator_downgrades_inferences_and_ungrounded_quotes():
    original = "Build a modern website quickly."
    raw = _sample_raw_response(original)
    validated = validate_and_ground_analysis(raw, original, model_used="gemini-2.5-flash")

    # CLM-01 stays CONFIRMED & verified
    assert validated.atomic_claims[0].status == "CONFIRMED"
    assert validated.atomic_claims[0].quote_verified is True

    # CLM-02 was OPINION marked CONFIRMED -> must be downgraded to UNCLEAR
    assert validated.atomic_claims[1].status == "UNCLEAR"

    # CLM-03 had ungrounded quote -> must be downgraded to UNCLEAR
    assert validated.atomic_claims[2].status == "UNCLEAR"
    assert validated.atomic_claims[2].quote_verified is False

    # CNF-02 had invented quote -> moved out of confirmed_decisions into unclear_information
    assert len(validated.confirmed_decisions) == 1
    assert validated.confirmed_decisions[0].id == "CNF-01"
    assert len(validated.unclear_information) == 2

    # DEL-C02 had ungrounded quote -> moved out of confirmed_deliverables into pending_deliverables
    assert len(validated.confirmed_deliverables) == 1
    assert len(validated.pending_deliverables) == 1

    # Matrix auto-fills all 13 dimensions
    assert len(validated.knowns_unknowns_matrix) == 13

    # Empty brief fields default to "To be confirmed"
    assert validated.project_brief.timeline_and_milestones == "To be confirmed"

    # Overview matches validated list lengths
    assert validated.overview.confirmed_count == 1
    assert validated.overview.unclear_count == 2
    assert validated.overview.missing_count == 1
    assert validated.overview.total_claims_count == 3


def test_health_reports_missing_api_key_without_exposing_secrets():
    def _missing_key_settings():
        return Settings(gemini_api_key="", gemini_model="gemini-2.5-flash")

    app.dependency_overrides[get_settings] = _missing_key_settings
    client = TestClient(app)
    res = client.get("/api/health")
    app.dependency_overrides.clear()

    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "configuration_error"
    assert body["gemini_configured"] is False
    assert "GEMINI_API_KEY" in body["message"]


def test_analyse_rejects_empty_and_oversized_input():
    client = TestClient(app)

    res_empty = client.post("/api/analyse", json={"project_request": "   "})
    assert res_empty.status_code == 422
    assert "paste a project request" in res_empty.json()["detail"].lower()

    def _small_limit():
        return Settings(gemini_api_key="test-key", max_input_length=20)

    app.dependency_overrides[get_settings] = _small_limit
    res_long = client.post("/api/analyse", json={"project_request": "x" * 25})
    app.dependency_overrides.clear()
    assert res_long.status_code == 400
    assert "exceeds the maximum length" in res_long.json()["detail"].lower()


def test_analyse_endpoint_with_missing_key_returns_503():
    def _missing_key_settings():
        return Settings(gemini_api_key="")

    app.dependency_overrides[get_settings] = _missing_key_settings
    client = TestClient(app)
    res = client.post("/api/analyse", json={"project_request": "Build a modern website quickly."})
    app.dependency_overrides.clear()

    assert res.status_code == 503
    assert "GEMINI_API_KEY" in res.json()["detail"]


def test_analyse_endpoint_mocked_service_success():
    original = "Build a modern website quickly."
    mock_service = MagicMock()
    mock_service.analyse_request.return_value = validate_and_ground_analysis(
        _sample_raw_response(original), original, "gemini-2.5-flash"
    )
    app.dependency_overrides[get_ai_service] = lambda: mock_service
    client = TestClient(app)
    res = client.post("/api/analyse", json={"project_request": original})
    app.dependency_overrides.clear()

    assert res.status_code == 200
    data = res.json()
    assert data["original_request"] == original
    assert data["overview"]["confirmed_count"] == 1
    assert len(data["knowns_unknowns_matrix"]) == 13


def test_cors_origin_list_strips_whitespace_and_trailing_slashes():
    s = Settings(
        cors_origins=" https://briefready.onrender.com/ , http://localhost:5173/ , "
    )
    assert s.cors_origin_list == [
        "https://briefready.onrender.com",
        "http://localhost:5173",
    ]
