import { useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, Pencil, Save, X } from "lucide-react";
import CopyButton from "./CopyButton";

function ConfirmedCard({ item, onSave, onCopyError }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    requirement: item.requirement,
    explanation: item.explanation,
  });

  function handleSave() {
    if (!draft.requirement.trim()) return;
    onSave(item.id, {
      requirement: draft.requirement.trim(),
      explanation: draft.explanation.trim() || item.explanation,
    });
    setEditing(false);
  }

  const copyPayload = `${item.requirement}\nQuote: "${item.supporting_quotation}"\nFIO: ${item.fio_classification}\nExplanation: ${item.explanation}`;

  return (
    <div className="rounded-lg border border-emerald-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#0F766E]">
            CONFIRMED
          </span>
          <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#2563EB]">
            {item.fio_classification}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {editing ? (
            <>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft({ requirement: item.requirement, explanation: item.explanation });
                  setEditing(false);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2 py-1 text-xs text-[#64748B] hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraft({ requirement: item.requirement, explanation: item.explanation });
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#1E293B] hover:bg-slate-50"
              >
                <Pencil className="h-3 w-3 text-[#64748B]" />
                Edit
              </button>
              <CopyButton text={copyPayload} size="xs" onError={onCopyError} />
            </>
          )}
        </div>
      </div>

      {editing ? (
        <div className="mt-3 space-y-2">
          <input
            type="text"
            value={draft.requirement}
            onChange={(e) => setDraft((p) => ({ ...p, requirement: e.target.value }))}
            className="w-full rounded-md border border-[#E2E8F0] px-3 py-1.5 text-sm font-medium text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
          />
          <textarea
            rows={2}
            value={draft.explanation}
            onChange={(e) => setDraft((p) => ({ ...p, explanation: e.target.value }))}
            className="w-full rounded-md border border-[#E2E8F0] px-3 py-1.5 text-xs text-[#64748B] focus:border-[#2563EB] focus:outline-none"
          />
        </div>
      ) : (
        <div className="mt-2.5 space-y-1.5">
          <p className="text-sm font-semibold text-[#1E293B]">{item.requirement}</p>
          <p className="rounded-md bg-[#F8FAFC] px-3 py-1.5 text-xs text-[#64748B]">
            <span className="font-medium text-[#1E293B]">Original quotation:</span> &ldquo;
            {item.supporting_quotation}&rdquo;
          </p>
          <p className="text-xs leading-relaxed text-[#64748B]">{item.explanation}</p>
        </div>
      )}
    </div>
  );
}

function UnclearCard({ item, onSave, onCopyError }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState({
    interpretation_or_uncertainty: item.interpretation_or_uncertainty,
    reason_needs_clarification: item.reason_needs_clarification,
    suggested_clarification: item.suggested_clarification,
  });

  function handleSave() {
    if (!draft.interpretation_or_uncertainty.trim()) return;
    onSave(item.id, {
      interpretation_or_uncertainty: draft.interpretation_or_uncertainty.trim(),
      reason_needs_clarification: draft.reason_needs_clarification.trim(),
      suggested_clarification: draft.suggested_clarification.trim(),
    });
    setEditing(false);
  }

  const copyPayload = `Unclear wording: "${item.original_wording}"\nUncertainty: ${item.interpretation_or_uncertainty}\nWhy clarify: ${item.reason_needs_clarification}\nSuggested clarification: ${item.suggested_clarification}`;

  return (
    <div className="rounded-lg border border-amber-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-500" aria-hidden="true" />
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
            UNCLEAR
          </span>
          <span className="rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#64748B]">
            {item.fio_classification}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {editing ? (
            <>
              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Save className="h-3.5 w-3.5" />
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2 py-1 text-xs text-[#64748B] hover:bg-slate-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setDraft({
                    interpretation_or_uncertainty: item.interpretation_or_uncertainty,
                    reason_needs_clarification: item.reason_needs_clarification,
                    suggested_clarification: item.suggested_clarification,
                  });
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#1E293B] hover:bg-slate-50"
              >
                <Pencil className="h-3 w-3 text-[#64748B]" />
                Edit
              </button>
              <CopyButton text={copyPayload} size="xs" onError={onCopyError} />
            </>
          )}
        </div>
      </div>

      <p className="mt-2.5 rounded-md bg-amber-50/50 px-3 py-1.5 text-xs text-[#1E293B]">
        <span className="font-semibold">Original wording:</span> &ldquo;{item.original_wording}
        &rdquo;
      </p>

      {editing ? (
        <div className="mt-3 space-y-2 text-xs">
          <label className="block">
            <span className="font-medium text-[#64748B]">Interpretation / uncertainty</span>
            <input
              type="text"
              value={draft.interpretation_or_uncertainty}
              onChange={(e) =>
                setDraft((p) => ({ ...p, interpretation_or_uncertainty: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-[#E2E8F0] px-2.5 py-1.5 text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="font-medium text-[#64748B]">Reason it needs clarification</span>
            <input
              type="text"
              value={draft.reason_needs_clarification}
              onChange={(e) =>
                setDraft((p) => ({ ...p, reason_needs_clarification: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-[#E2E8F0] px-2.5 py-1.5 text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
            />
          </label>
          <label className="block">
            <span className="font-medium text-[#64748B]">Suggested clarification</span>
            <input
              type="text"
              value={draft.suggested_clarification}
              onChange={(e) =>
                setDraft((p) => ({ ...p, suggested_clarification: e.target.value }))
              }
              className="mt-1 w-full rounded-md border border-[#E2E8F0] px-2.5 py-1.5 text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
            />
          </label>
        </div>
      ) : (
        <dl className="mt-2.5 space-y-1 text-xs text-[#64748B]">
          <div>
            <dt className="inline font-semibold text-[#1E293B]">Uncertainty: </dt>
            <dd className="inline">{item.interpretation_or_uncertainty}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-[#1E293B]">Why it needs clarification: </dt>
            <dd className="inline">{item.reason_needs_clarification}</dd>
          </div>
          <div>
            <dt className="inline font-semibold text-[#0F766E]">Suggested clarification: </dt>
            <dd className="inline text-[#1E293B]">{item.suggested_clarification}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

export default function RequirementSections({
  confirmedDecisions,
  unclearInformation,
  missingDecisions,
  onUpdateConfirmed,
  onUpdateUnclear,
  onCopyError,
}) {
  return (
    <div className="space-y-8">
      {/* SECTION C: Confirmed Decisions */}
      <section aria-labelledby="section-confirmed">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-[#0F766E]" />
            <h2 id="section-confirmed" className="text-lg font-semibold text-[#1E293B]">
              Confirmed Decisions ({confirmedDecisions.length})
            </h2>
          </div>
          {confirmedDecisions.length > 0 && (
            <CopyButton
              label="Copy All"
              text={confirmedDecisions
                .map((c, i) => `${i + 1}. ${c.requirement} (Quote: "${c.supporting_quotation}")`)
                .join("\n")}
              onError={onCopyError}
            />
          )}
        </div>

        {confirmedDecisions.length === 0 ? (
          <p className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B]">
            No requirements were explicitly confirmed with verbatim evidence yet.
          </p>
        ) : (
          <div className="space-y-3">
            {confirmedDecisions.map((item) => (
              <ConfirmedCard
                key={item.id}
                item={item}
                onSave={onUpdateConfirmed}
                onCopyError={onCopyError}
              />
            ))}
          </div>
        )}
      </section>

      {/* SECTION D: Unclear Information */}
      <section aria-labelledby="section-unclear">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-amber-600" />
            <h2 id="section-unclear" className="text-lg font-semibold text-[#1E293B]">
              Unclear Information ({unclearInformation.length})
            </h2>
          </div>
        </div>

        {unclearInformation.length === 0 ? (
          <p className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B]">
            No ambiguous or subjective statements remain unclarified.
          </p>
        ) : (
          <div className="space-y-3">
            {unclearInformation.map((item) => (
              <UnclearCard
                key={item.id}
                item={item}
                onSave={onUpdateUnclear}
                onCopyError={onCopyError}
              />
            ))}
          </div>
        )}
      </section>

      {/* SECTION E: Missing Decisions */}
      <section aria-labelledby="section-missing">
        <div className="mb-3 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-rose-600" />
          <h2 id="section-missing" className="text-lg font-semibold text-[#1E293B]">
            Missing Decisions ({missingDecisions.length})
          </h2>
        </div>

        {missingDecisions.length === 0 ? (
          <p className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B]">
            No critical project decisions appear missing.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {missingDecisions.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-rose-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500" aria-hidden="true" />
                    <span className="rounded-full border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700">
                      MISSING
                    </span>
                  </div>
                  <CopyButton
                    text={`${item.dimension}: ${item.suggested_question}`}
                    size="xs"
                    onError={onCopyError}
                  />
                </div>
                <h3 className="mt-2 text-sm font-semibold text-[#1E293B]">{item.dimension}</h3>
                <p className="mt-1 text-xs text-[#64748B]">
                  <span className="font-medium text-[#1E293B]">Why it matters:</span>{" "}
                  {item.why_it_matters}
                </p>
                <p className="mt-1.5 text-xs text-[#2563EB]">
                  <span className="font-medium">Suggested question:</span>{" "}
                  {item.suggested_question}
                </p>
                <p className="mt-2 text-[11px] italic text-[#64748B]">
                  {item.supporting_info_note}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
