import { useState } from "react";
import { CheckCircle2, Loader2, MessageSquareQuote, Pencil, RefreshCw, Save, X } from "lucide-react";
import CopyButton from "./CopyButton";
import { formatQuestionnaireText } from "../utils/clipboard";

const PRIORITY_STYLE = {
  High: "bg-rose-50 text-rose-700 border-rose-200",
  Medium: "bg-amber-50 text-amber-800 border-amber-200",
  Low: "bg-slate-100 text-[#64748B] border-[#E2E8F0]",
};

function QuestionRow({ item, index, onEditQuestion, onAnswerChange, onCopyError, disabled }) {
  const [editing, setEditing] = useState(false);
  const [draftQuestion, setDraftQuestion] = useState(item.question);

  function handleSave() {
    if (!draftQuestion.trim()) return;
    onEditQuestion(item.id, draftQuestion.trim());
    setEditing(false);
  }

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Q{index + 1}</span>
          <span
            className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
              PRIORITY_STYLE[item.priority] || PRIORITY_STYLE.Medium
            }`}
          >
            {item.priority} Priority
          </span>
          {item.status === "resolved" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#0F766E]">
              <CheckCircle2 className="h-3 w-3" />
              Resolved
            </span>
          )}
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
                  setDraftQuestion(item.question);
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
                disabled={disabled}
                onClick={() => {
                  setDraftQuestion(item.question);
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#1E293B] hover:bg-slate-50 disabled:opacity-50"
              >
                <Pencil className="h-3 w-3 text-[#64748B]" />
                Edit
              </button>
              <CopyButton text={item.question} size="xs" onError={onCopyError} />
            </>
          )}
        </div>
      </div>

      {editing ? (
        <input
          type="text"
          value={draftQuestion}
          onChange={(e) => setDraftQuestion(e.target.value)}
          className="mt-2.5 w-full rounded-md border border-[#E2E8F0] px-3 py-1.5 text-sm font-medium text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
        />
      ) : (
        <p className="mt-2 text-sm font-semibold text-[#1E293B]">{item.question}</p>
      )}

      <p className="mt-1 text-xs text-[#64748B]">
        <span className="font-medium">Related gap:</span> {item.related_requirement}
      </p>

      <div className="mt-3">
        <label htmlFor={`answer-${item.id}`} className="sr-only">
          Client answer for {item.question}
        </label>
        <textarea
          id={`answer-${item.id}`}
          rows={2}
          disabled={disabled}
          value={item.answer || ""}
          onChange={(e) => onAnswerChange(item.id, e.target.value)}
          placeholder="Enter the client's answer here (leave blank if still pending)..."
          className="w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#1E293B] placeholder-[#64748B]/70 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 disabled:opacity-60"
        />
      </div>
    </div>
  );
}

export default function QuestionnaireSection({
  questionnaire = [],
  resolutionNotes = [],
  onEditQuestion,
  onAnswerChange,
  onRegenerateBrief,
  isUpdating,
  updateError,
  onCopyError,
}) {
  return (
    <section aria-labelledby="section-questionnaire" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquareQuote className="h-5 w-5 text-[#2563EB]" />
          <h2 id="section-questionnaire" className="text-lg font-semibold text-[#1E293B]">
            Prioritised Client Questionnaire ({questionnaire.length})
          </h2>
        </div>
        <CopyButton
          label="Copy All Questions"
          text={formatQuestionnaireText(questionnaire)}
          onError={onCopyError}
        />
      </div>

      <p className="text-sm text-[#64748B]">
        Send these tailored questions to your client or fill in their answers below, then click{" "}
        <strong className="text-[#1E293B]">Generate Updated Brief</strong>. Only answers that
        genuinely resolve uncertainty will be promoted to Confirmed.
      </p>

      {resolutionNotes.length > 0 && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-xs text-[#1E293B]">
          <p className="font-semibold text-[#2563EB]">Clarification Update Summary</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#64748B]">
            {resolutionNotes.map((note, idx) => (
              <li key={idx}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {questionnaire.length === 0 ? (
        <p className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B]">
          No open questions remain.
        </p>
      ) : (
        <div className="space-y-3">
          {questionnaire.map((item, idx) => (
            <QuestionRow
              key={item.id}
              item={item}
              index={idx}
              disabled={isUpdating}
              onEditQuestion={onEditQuestion}
              onAnswerChange={onAnswerChange}
              onCopyError={onCopyError}
            />
          ))}
        </div>
      )}

      {updateError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {updateError}
        </div>
      )}

      <div className="flex justify-end pt-1">
        <button
          type="button"
          disabled={isUpdating}
          onClick={onRegenerateBrief}
          className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/40 disabled:cursor-not-allowed disabled:bg-teal-600/60"
        >
          {isUpdating ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Preparing your project brief...</span>
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              <span>Generate Updated Brief</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
