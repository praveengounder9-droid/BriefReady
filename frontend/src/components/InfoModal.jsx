import { X } from "lucide-react";

export default function InfoModal({ mode, onClose }) {
  if (!mode) return null;

  const isHow = mode === "how";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 id="modal-title" className="text-lg font-semibold text-[#1E293B]">
              {isHow ? "How BriefReady Works" : "About BriefReady"}
            </h2>
            <p className="mt-1 text-sm text-[#64748B]">
              {isHow
                ? "Evidence-first requirement clarification powered by Gemini."
                : "From informal client messages to structured, confirmed project briefs."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#1E293B]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isHow ? (
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#1E293B]">
            <div>
              <h3 className="font-semibold text-[#2563EB]">1. Atomic Claim Extraction</h3>
              <p className="mt-1 text-[#64748B]">
                Every sentence in your pasted request is broken into standalone requirements or
                decisions, paired with exact supporting quotations from the original text.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#2563EB]">2. FIO & Requirement Classification</h3>
              <p className="mt-1 text-[#64748B]">
                Each claim is classified as a <strong>Fact</strong> (explicitly stated),{" "}
                <strong>Inference</strong> (implied, unconfirmed), or <strong>Opinion</strong>{" "}
                (subjective wording like &ldquo;modern&rdquo; or &ldquo;quickly&rdquo;). Only
                verified facts become <strong>CONFIRMED</strong>; inferences and opinions stay{" "}
                <strong>UNCLEAR</strong>, and omitted scope is marked <strong>MISSING</strong>.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#2563EB]">
                3. Knowns vs. Unknowns &amp; Assumption Mapping
              </h3>
              <p className="mt-1 text-[#64748B]">
                BriefReady audits 13 project dimensions and scores underlying assumptions by
                impact and uncertainty so high-risk questions appear first.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-[#2563EB]">
                4. Client Clarification Loop &amp; Editable Brief
              </h3>
              <p className="mt-1 text-[#64748B]">
                Send or enter the client&rsquo;s answers, click{" "}
                <strong>Generate Updated Brief</strong>, and BriefReady promotes only genuinely
                resolved items while marking unresolved gaps as{" "}
                <em>&ldquo;To be confirmed&rdquo;</em>. Everything can be edited and copied.
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4 space-y-4 text-sm leading-relaxed text-[#64748B]">
            <p>
              <strong className="text-[#1E293B]">BriefReady</strong> helps freelancers, independent
              developers, and small teams avoid costly misunderstandings caused by vague client
              requests sent via chat or email.
            </p>
            <p>
              Instead of silently inventing deadlines, pages, or features, BriefReady keeps
              evidence traceable to the original wording, separates confirmed decisions from
              questionable assumptions, and generates targeted client questions.
            </p>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs text-[#64748B]">
              <strong className="text-[#1E293B]">Responsible AI Notice:</strong> Submitted text is
              processed by the Google Gemini API through the BriefReady backend. Avoid pasting
              passwords, payment card details, or confidential personal data.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
