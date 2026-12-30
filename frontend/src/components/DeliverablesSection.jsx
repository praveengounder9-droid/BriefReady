import { useState } from "react";
import { CheckSquare, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import CopyButton from "./CopyButton";
import { formatDeliverablesText } from "../utils/clipboard";

function DeliverableGroup({
  title,
  subtitle,
  items,
  category,
  onToggle,
  onEdit,
  onRemove,
  onAdd,
  badgeClass,
}) {
  const [newText, setNewText] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [draftText, setDraftText] = useState("");

  function handleAdd(e) {
    e.preventDefault();
    const cleaned = newText.trim();
    if (!cleaned) return;
    onAdd(category, cleaned);
    setNewText("");
  }

  function startEdit(item) {
    setEditingId(item.id);
    setDraftText(item.text);
  }

  function saveEdit(id) {
    const cleaned = draftText.trim();
    if (!cleaned) return;
    onEdit(category, id, cleaned);
    setEditingId(null);
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
        <div>
          <h3 className="text-sm font-semibold text-[#1E293B]">{title}</h3>
          <p className="text-xs text-[#64748B]">{subtitle}</p>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${badgeClass}`}>
          {items.length} item{items.length === 1 ? "" : "s"}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="py-4 text-xs italic text-[#64748B]">No items in this section yet.</p>
      ) : (
        <ul className="divide-y divide-[#E2E8F0]">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
              <div className="flex flex-1 items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={Boolean(item.completed)}
                  onChange={() => onToggle(category, item.id)}
                  aria-label={`Mark ${item.text} complete`}
                  className="mt-1 h-4 w-4 rounded border-[#E2E8F0] text-[#2563EB] focus:ring-[#2563EB]"
                />
                {editingId === item.id ? (
                  <div className="flex flex-1 items-center gap-1.5">
                    <input
                      type="text"
                      value={draftText}
                      onChange={(e) => setDraftText(e.target.value)}
                      className="w-full rounded-md border border-[#E2E8F0] px-2.5 py-1 text-sm text-[#1E293B] focus:border-[#2563EB] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => saveEdit(item.id)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2 py-1 text-xs font-medium text-white"
                    >
                      <Save className="h-3.5 w-3.5" />
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-md border border-[#E2E8F0] p-1 text-[#64748B]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex-1">
                    <span
                      className={`text-sm ${
                        item.completed ? "text-[#64748B] line-through" : "text-[#1E293B]"
                      }`}
                    >
                      {item.text}
                    </span>
                    {item.supporting_quotation && (
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        Evidence: &ldquo;{item.supporting_quotation}&rdquo;
                      </p>
                    )}
                  </div>
                )}
              </div>

              {editingId !== item.id && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="rounded p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#1E293B]"
                    aria-label="Edit deliverable"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(category, item.id)}
                    className="rounded p-1 text-[#64748B] hover:bg-rose-50 hover:text-rose-600"
                    aria-label="Remove deliverable"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="mt-3 flex gap-2 border-t border-[#E2E8F0] pt-3">
        <input
          type="text"
          value={newText}
          onChange={(e) => setNewText(e.target.value)}
          placeholder="Add deliverable item..."
          className="flex-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-sm text-[#1E293B] placeholder-[#64748B]/70 focus:border-[#2563EB] focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#1E293B] hover:border-[#2563EB]/40 hover:text-[#2563EB]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>
    </div>
  );
}

export default function DeliverablesSection({
  confirmedDeliverables = [],
  pendingDeliverables = [],
  onToggle,
  onEdit,
  onRemove,
  onAdd,
  onCopyError,
}) {
  return (
    <section aria-labelledby="section-deliverables" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CheckSquare className="h-5 w-5 text-[#0F766E]" />
          <h2 id="section-deliverables" className="text-lg font-semibold text-[#1E293B]">
            Deliverables Checklist
          </h2>
        </div>
        <CopyButton
          label="Copy Checklist"
          text={formatDeliverablesText(confirmedDeliverables, pendingDeliverables)}
          onError={onCopyError}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <DeliverableGroup
          title="A. Confirmed Deliverables"
          subtitle="Explicitly requested deliverables backed by source evidence."
          items={confirmedDeliverables}
          category="confirmed"
          badgeClass="border-emerald-200 bg-emerald-50 text-[#0F766E]"
          onToggle={onToggle}
          onEdit={onEdit}
          onRemove={onRemove}
          onAdd={onAdd}
        />
        <DeliverableGroup
          title="B. Pending Deliverables / To Be Confirmed"
          subtitle="Inferred or unconfirmed items awaiting client sign-off."
          items={pendingDeliverables}
          category="pending"
          badgeClass="border-amber-200 bg-amber-50 text-amber-800"
          onToggle={onToggle}
          onEdit={onEdit}
          onRemove={onRemove}
          onAdd={onAdd}
        />
      </div>
    </section>
  );
}
