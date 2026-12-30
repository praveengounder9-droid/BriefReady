import { useState } from "react";
import { FileText, Pencil, Save, X } from "lucide-react";
import CopyButton from "./CopyButton";
import { BRIEF_SECTIONS, formatBriefText } from "../utils/clipboard";

function BriefSectionCard({ number, title, value, onSave, onCopyError }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  function handleSave() {
    onSave(draft.trim() || "To be confirmed");
    setEditing(false);
  }

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[#1E293B]">
          <span className="mr-1.5 text-[#2563EB]">{number}.</span>
          {title}
        </h3>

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
                  setDraft(value);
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
                  setDraft(value);
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-xs font-medium text-[#1E293B] hover:bg-slate-50"
              >
                <Pencil className="h-3 w-3 text-[#64748B]" />
                Edit
              </button>
              <CopyButton text={`${number}. ${title}\n${value}`} size="xs" onError={onCopyError} />
            </>
          )}
        </div>
      </div>

      {editing ? (
        <textarea
          rows={4}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="mt-3 w-full rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm leading-relaxed text-[#1E293B] focus:border-[#2563EB] focus:bg-white focus:outline-none"
        />
      ) : (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#1E293B]">
          {value || "To be confirmed"}
        </p>
      )}
    </div>
  );
}

export default function ProjectBriefSection({ projectBrief = {}, onUpdateSection, onCopyError }) {
  return (
    <section aria-labelledby="section-brief" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-[#2563EB]" />
          <div>
            <h2 id="section-brief" className="text-lg font-semibold text-[#1E293B]">
              Structured Project Brief
            </h2>
            <p className="text-xs text-[#64748B]">
              Generated strictly from confirmed requirements. Unresolved items remain marked
              &ldquo;To be confirmed&rdquo;.
            </p>
          </div>
        </div>
        <CopyButton
          label="Copy All"
          copiedLabel="Copied Brief"
          variant="primary"
          text={formatBriefText(projectBrief)}
          onError={onCopyError}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {BRIEF_SECTIONS.map(({ key, number, title }) => (
          <BriefSectionCard
            key={key}
            number={number}
            title={title}
            value={projectBrief[key] || "To be confirmed"}
            onSave={(updatedValue) => onUpdateSection(key, updatedValue)}
            onCopyError={onCopyError}
          />
        ))}
      </div>
    </section>
  );
}
