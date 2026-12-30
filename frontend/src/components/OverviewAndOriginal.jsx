import { useState } from "react";
import { ChevronDown, ChevronUp, Quote, ShieldCheck } from "lucide-react";

const STATUS_BADGE = {
  CONFIRMED: "bg-emerald-50 text-[#0F766E] border-emerald-200",
  UNCLEAR: "bg-amber-50 text-amber-800 border-amber-200",
  MISSING: "bg-rose-50 text-rose-700 border-rose-200",
};

const FIO_BADGE = {
  FACT: "bg-blue-50 text-[#2563EB] border-blue-200",
  INFERENCE: "bg-slate-100 text-[#64748B] border-[#E2E8F0]",
  OPINION: "bg-amber-50 text-amber-700 border-amber-200",
};

export default function OverviewAndOriginal({ analysis }) {
  const [showClaims, setShowClaims] = useState(true);
  const { overview, original_request, atomic_claims = [] } = analysis;

  const stats = [
    {
      label: "Confirmed requirements",
      value: overview.confirmed_count,
      tone: "border-emerald-200 bg-emerald-50/40 text-[#0F766E]",
    },
    {
      label: "Unclear requirements",
      value: overview.unclear_count,
      tone: "border-amber-200 bg-amber-50/40 text-amber-800",
    },
    {
      label: "Missing decisions",
      value: overview.missing_count,
      tone: "border-rose-200 bg-rose-50/40 text-rose-700",
    },
    {
      label: "Total atomic claims",
      value: overview.total_claims_count,
      tone: "border-[#E2E8F0] bg-white text-[#1E293B]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* SECTION A: Analysis Overview */}
      <section aria-labelledby="section-overview">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="section-overview" className="text-lg font-semibold text-[#1E293B]">
            Analysis Overview
          </h2>
          {analysis.model_used && (
            <span className="text-xs text-[#64748B]">Model: {analysis.model_used}</span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className={`rounded-xl border px-4 py-3.5 shadow-sm ${stat.tone}`}
            >
              <p className="text-2xl font-bold tracking-tight">{stat.value}</p>
              <p className="mt-0.5 text-xs font-medium opacity-90">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION B: Original Request */}
      <section
        aria-labelledby="section-original-request"
        className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Quote className="h-4 w-4 text-[#2563EB]" />
            <h2 id="section-original-request" className="text-base font-semibold text-[#1E293B]">
              Original Project Request
            </h2>
          </div>
          <span className="text-xs text-[#64748B]">Source of truth for all quotations</span>
        </div>
        <blockquote className="mt-3 whitespace-pre-wrap rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm leading-relaxed text-[#1E293B]">
          {original_request}
        </blockquote>

        {/* Atomic Claims Breakdown */}
        <div className="mt-4 border-t border-[#E2E8F0] pt-4">
          <button
            type="button"
            onClick={() => setShowClaims((prev) => !prev)}
            className="flex w-full items-center justify-between text-left text-sm font-medium text-[#1E293B] hover:text-[#2563EB]"
          >
            <span>Extracted Atomic Claims ({atomic_claims.length})</span>
            {showClaims ? (
              <ChevronUp className="h-4 w-4 text-[#64748B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#64748B]" />
            )}
          </button>

          {showClaims && (
            <div className="mt-3 space-y-2.5">
              {atomic_claims.map((claim) => (
                <div
                  key={claim.id}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/70 p-3.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#64748B]">
                        {claim.id}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                          STATUS_BADGE[claim.status] || STATUS_BADGE.UNCLEAR
                        }`}
                      >
                        {claim.status}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                          FIO_BADGE[claim.fio_classification] || FIO_BADGE.INFERENCE
                        }`}
                      >
                        {claim.fio_classification}
                      </span>
                      {claim.quote_verified && (
                        <span className="inline-flex items-center gap-1 text-xs text-[#0F766E]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified quote
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 font-medium text-[#1E293B]">{claim.claim}</p>
                  {claim.supporting_quotation ? (
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      <span className="font-medium text-[#1E293B]">Supporting quote:</span>{" "}
                      &ldquo;{claim.supporting_quotation}&rdquo;
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs italic text-[#64748B]">
                      No supporting information was provided in the original request.
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#64748B]">{claim.explanation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
