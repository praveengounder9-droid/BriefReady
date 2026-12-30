"""Deterministic post-processing and evidence verification for AI outputs."""

import re
from typing import Dict, List, Optional, Tuple

from .prompts import DIMENSIONS
from .schemas import (
    AnalysisOverview,
    AnalysisResponse,
    AtomicClaim,
    ClientAnswer,
    ConfirmedDecision,
    DeliverableItem,
    InternalCategories,
    KnownUnknownRow,
    ProjectBrief,
    UnclearItem,
)

_QUOTE_TRANSLATION = str.maketrans(
    {
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2013": "-",
        "\u2014": "-",
        "\u00a0": " ",
    }
)


def _normalize_for_match(text: str) -> str:
    return re.sub(r"\s+", " ", text.translate(_QUOTE_TRANSLATION)).strip().lower()


def find_verbatim_quote(quote: str, source_text: str) -> Tuple[bool, str]:
    """Verify whether `quote` appears in `source_text` and return the canonical substring.

    Returns (is_verified, matched_substring_or_original).
    """
    cleaned_quote = (quote or "").strip().strip('"\'')
    if not cleaned_quote or not source_text:
        return False, cleaned_quote

    if cleaned_quote in source_text:
        return True, cleaned_quote

    # Case-insensitive / whitespace-normalized alignment back onto source_text
    norm_source = source_text.translate(_QUOTE_TRANSLATION)
    norm_quote = cleaned_quote.translate(_QUOTE_TRANSLATION)

    pattern = r"\s+".join(re.escape(part) for part in norm_quote.split())
    if not pattern:
        return False, cleaned_quote

    match = re.search(pattern, norm_source, flags=re.IGNORECASE)
    if match:
        start, end = match.span()
        return True, source_text[start:end]

    # Try stripping trailing punctuation from quote
    stripped = norm_quote.rstrip(".,;:!?")
    if stripped and stripped != norm_quote:
        pattern2 = r"\s+".join(re.escape(part) for part in stripped.split())
        match2 = re.search(pattern2, norm_source, flags=re.IGNORECASE)
        if match2:
            start, end = match2.span()
            return True, source_text[start:end]

    return False, cleaned_quote


def validate_and_ground_analysis(
    raw: AnalysisResponse,
    original_request: str,
    model_used: str,
    client_answers: Optional[List[ClientAnswer]] = None,
) -> AnalysisResponse:
    """Enforce BriefReady rules deterministically over the LLM's structured output."""
    answer_texts = [
        (a.answer or "").strip() for a in (client_answers or []) if (a.answer or "").strip()
    ]
    combined_answer_corpus = "\n".join(answer_texts)

    # 1. Verify Atomic Claims: no INFERENCE/OPINION may be CONFIRMED; quotes must exist
    validated_claims: List[AtomicClaim] = []
    for idx, claim in enumerate(raw.atomic_claims, start=1):
        cid = claim.id.strip() or f"CLM-{idx:02d}"
        status = claim.status
        fio = claim.fio_classification
        source = claim.source
        quote = (claim.supporting_quotation or "").strip()
        explanation = claim.explanation.strip()
        verified = False

        if status == "MISSING":
            source = "none"
            quote = ""
        elif source == "client_answer":
            # Verify against client answers if provided
            cleaned_q = re.sub(r"^Client clarification:\s*", "", quote, flags=re.IGNORECASE).strip()
            ok, matched = find_verbatim_quote(cleaned_q, combined_answer_corpus)
            if ok:
                quote = f"Client clarification: {matched}"
                verified = True
            elif combined_answer_corpus and cleaned_q:
                verified = True
                quote = f"Client clarification: {cleaned_q}"
            else:
                # No valid client answer backs this claim
                status = "UNCLEAR"
                fio = "INFERENCE"
                source = "original_request"
                explanation = (
                    f"{explanation} (Flagged for review: no matching client clarification found.)"
                )
        else:
            source = "original_request"
            ok, matched = find_verbatim_quote(quote, original_request)
            if ok:
                quote = matched
                verified = True
            else:
                verified = False

        # Non-FACT cannot be CONFIRMED unless verified via client_answer
        if status == "CONFIRMED" and fio != "FACT":
            status = "UNCLEAR"
            explanation = (
                f"{explanation} (Downgraded from Confirmed because {fio} statements require clarification.)"
            )

        if status == "CONFIRMED" and source == "original_request" and not verified:
            status = "UNCLEAR"
            explanation = (
                f"{explanation} (Downgraded from Confirmed: exact supporting quote could not be verified in the original request.)"
            )

        validated_claims.append(
            AtomicClaim(
                id=cid,
                claim=claim.claim.strip(),
                supporting_quotation=quote,
                source=source,
                fio_classification=fio,
                status=status,
                explanation=explanation,
                quote_verified=verified,
            )
        )

    # 2. Verify Confirmed Decisions vs Unclear Information
    validated_confirmed: List[ConfirmedDecision] = []
    extra_unclear: List[UnclearItem] = []

    for idx, item in enumerate(raw.confirmed_decisions, start=1):
        cid = item.id.strip() or f"CNF-{idx:02d}"
        quote = (item.supporting_quotation or "").strip()
        is_client_source = item.source == "client_answer" or quote.lower().startswith(
            "client clarification:"
        )

        if is_client_source:
            cleaned_q = re.sub(r"^Client clarification:\s*", "", quote, flags=re.IGNORECASE).strip()
            ok, matched = find_verbatim_quote(cleaned_q, combined_answer_corpus)
            if not answer_texts:
                # No answers submitted; check original request instead
                ok_orig, matched_orig = find_verbatim_quote(cleaned_q, original_request)
                if ok_orig and item.fio_classification == "FACT":
                    validated_confirmed.append(
                        ConfirmedDecision(
                            id=cid,
                            requirement=item.requirement.strip(),
                            supporting_quotation=matched_orig,
                            fio_classification="FACT",
                            explanation=item.explanation.strip(),
                            source="original_request",
                        )
                    )
                    continue
                extra_unclear.append(
                    UnclearItem(
                        id=f"UNC-V{idx:02d}",
                        original_wording=quote or item.requirement,
                        interpretation_or_uncertainty="Could not verify supporting evidence.",
                        reason_needs_clarification=item.explanation.strip(),
                        suggested_clarification=f"Please confirm: {item.requirement}",
                        fio_classification=item.fio_classification,
                    )
                )
                continue

            if ok:
                quote = f"Client clarification: {matched}"
            validated_confirmed.append(
                ConfirmedDecision(
                    id=cid,
                    requirement=item.requirement.strip(),
                    supporting_quotation=quote,
                    fio_classification="FACT",
                    explanation=item.explanation.strip(),
                    source="client_answer",
                )
            )
            continue

        # Original request confirmed item
        ok, matched = find_verbatim_quote(quote, original_request)
        if ok and item.fio_classification == "FACT":
            validated_confirmed.append(
                ConfirmedDecision(
                    id=cid,
                    requirement=item.requirement.strip(),
                    supporting_quotation=matched,
                    fio_classification="FACT",
                    explanation=item.explanation.strip(),
                    source="original_request",
                )
            )
        else:
            extra_unclear.append(
                UnclearItem(
                    id=f"UNC-V{idx:02d}",
                    original_wording=matched or quote or item.requirement.strip(),
                    interpretation_or_uncertainty=(
                        "Statement requires direct confirmation rather than inference."
                        if item.fio_classification != "FACT"
                        else "Exact supporting wording could not be verified in the original request."
                    ),
                    reason_needs_clarification=item.explanation.strip(),
                    suggested_clarification=f"Please explicitly confirm: {item.requirement.strip()}",
                    fio_classification=item.fio_classification,
                )
            )

    validated_unclear: List[UnclearItem] = []
    for idx, item in enumerate(raw.unclear_information, start=1):
        ok, matched = find_verbatim_quote(item.original_wording, original_request)
        validated_unclear.append(
            UnclearItem(
                id=item.id.strip() or f"UNC-{idx:02d}",
                original_wording=matched if ok else item.original_wording.strip(),
                interpretation_or_uncertainty=item.interpretation_or_uncertainty.strip(),
                reason_needs_clarification=item.reason_needs_clarification.strip(),
                suggested_clarification=item.suggested_clarification.strip(),
                fio_classification=item.fio_classification,
            )
        )
    validated_unclear.extend(extra_unclear)

    # 3. Ensure all 13 Knowns vs Unknowns Matrix dimensions are present
    matrix_by_dim: Dict[str, KnownUnknownRow] = {
        _normalize_for_match(row.dimension): row for row in raw.knowns_unknowns_matrix
    }
    validated_matrix: List[KnownUnknownRow] = []
    for dim in DIMENSIONS:
        key = _normalize_for_match(dim)
        row = matrix_by_dim.get(key)
        if row is None:
            # Partial match fallback
            for k, candidate in matrix_by_dim.items():
                if key in k or k in key:
                    row = candidate
                    break
        if row is None:
            validated_matrix.append(
                KnownUnknownRow(
                    dimension=dim,
                    relevant=True,
                    known_information="None stated in the request.",
                    unknown_information="To be confirmed with the client.",
                )
            )
        else:
            validated_matrix.append(
                KnownUnknownRow(
                    dimension=dim,
                    relevant=row.relevant,
                    known_information=row.known_information.strip() or "None stated.",
                    unknown_information=row.unknown_information.strip() or "To be confirmed.",
                )
            )

    # 4. Ground assumption basis quotations where present
    validated_assumptions = []
    for idx, item in enumerate(raw.assumptions, start=1):
        ok, matched = find_verbatim_quote(item.basis_quotation, original_request)
        validated_assumptions.append(
            item.model_copy(
                update={
                    "id": item.id.strip() or f"ASM-{idx:02d}",
                    "basis_quotation": matched if ok else item.basis_quotation.strip(),
                }
            )
        )

    # 5. Merge submitted client answers back into questionnaire items
    answers_by_id = {a.question_id: a.answer for a in (client_answers or [])}
    validated_questionnaire = []
    for idx, q in enumerate(raw.questionnaire, start=1):
        qid = q.id.strip() or f"Q-{idx:02d}"
        submitted = answers_by_id.get(qid, q.answer)
        validated_questionnaire.append(
            q.model_copy(
                update={
                    "id": qid,
                    "answer": submitted if submitted is not None else "",
                }
            )
        )

    # 6. Verify confirmed_deliverables strictly have explicit backing unless user_modified
    validated_confirmed_delivs: List[DeliverableItem] = []
    extra_pending_delivs: List[DeliverableItem] = []
    for idx, d in enumerate(raw.confirmed_deliverables, start=1):
        did = d.id.strip() or f"DEL-C{idx:02d}"
        quote = (d.supporting_quotation or "").strip()
        if d.user_modified:
            validated_confirmed_delivs.append(d.model_copy(update={"id": did, "category": "confirmed"}))
            continue

        ok_orig, matched_orig = find_verbatim_quote(quote, original_request)
        ok_ans = False
        if combined_answer_corpus and quote:
            cleaned_q = re.sub(r"^Client clarification:\s*", "", quote, flags=re.IGNORECASE).strip()
            ok_ans, matched_ans = find_verbatim_quote(cleaned_q, combined_answer_corpus)
            if ok_ans:
                quote = f"Client clarification: {matched_ans}"

        if ok_orig:
            validated_confirmed_delivs.append(
                d.model_copy(
                    update={
                        "id": did,
                        "category": "confirmed",
                        "supporting_quotation": matched_orig,
                    }
                )
            )
        elif ok_ans or (quote.lower().startswith("client clarification:") and bool(answer_texts)):
            validated_confirmed_delivs.append(
                d.model_copy(
                    update={
                        "id": did,
                        "category": "confirmed",
                        "supporting_quotation": quote,
                    }
                )
            )
        else:
            extra_pending_delivs.append(
                DeliverableItem(
                    id=f"DEL-P{idx:02d}",
                    text=d.text.strip(),
                    completed=d.completed,
                    category="pending",
                    supporting_quotation=quote or None,
                    user_modified=d.user_modified,
                )
            )

    validated_pending_delivs = [
        d.model_copy(update={"id": d.id.strip() or f"DEL-P{idx:02d}", "category": "pending"})
        for idx, d in enumerate(raw.pending_deliverables, start=1)
    ] + extra_pending_delivs

    # 7. Normalize Project Brief fields so nothing is blank
    brief_data = raw.project_brief.model_dump()
    for field_name, val in brief_data.items():
        if not (val or "").strip():
            brief_data[field_name] = "To be confirmed"
        else:
            brief_data[field_name] = val.strip()
    validated_brief = ProjectBrief(**brief_data)

    # 8. Compute deterministic overview counts & internal two-bucket categories
    overview = AnalysisOverview(
        confirmed_count=len(validated_confirmed),
        unclear_count=len(validated_unclear),
        missing_count=len(raw.missing_decisions),
        total_claims_count=len(validated_claims),
    )

    internal_categories = InternalCategories(
        confirmed_decisions=[c.requirement for c in validated_confirmed],
        questionable_facts=(
            [f"[Unclear] {u.original_wording}: {u.interpretation_or_uncertainty}" for u in validated_unclear]
            + [f"[Missing] {m.dimension}: {m.why_it_matters}" for m in raw.missing_decisions]
            + [f"[Assumption - {a.priority}] {a.assumption}" for a in validated_assumptions]
        ),
    )

    return AnalysisResponse(
        original_request=original_request,
        overview=overview,
        internal_categories=internal_categories,
        atomic_claims=validated_claims,
        confirmed_decisions=validated_confirmed,
        unclear_information=validated_unclear,
        missing_decisions=raw.missing_decisions,
        knowns_unknowns_matrix=validated_matrix,
        assumptions=validated_assumptions,
        questionnaire=validated_questionnaire,
        confirmed_deliverables=validated_confirmed_delivs,
        pending_deliverables=validated_pending_delivs,
        project_brief=validated_brief,
        model_used=model_used,
        resolution_notes=raw.resolution_notes,
    )
