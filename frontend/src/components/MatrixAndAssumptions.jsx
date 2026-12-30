import { Layers, ShieldAlert } from "lucide-react";
import CopyButton from "./CopyButton";
import { formatMatrixText } from "../utils/clipboard";

const LEVEL_STYLES = {
  High: "bg-rose-50 text-rose-700 border-rose-200",
  Medium: "bg-amber-50 text-amber-800 border-amber-200",
  Low: "bg-slate-100 text-[#64748B] border-[#E2E8F0]",
};

export default function MatrixAndAssumptions({ matrix = [], assumptions = [], onCopyError }) {
  return (
    <div className="space-y-8">
      {/* SECTION F: Knowns vs. Unknowns Matrix */}
      <section aria-labelledby="section-matrix">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-[#2563EB]" />
            <h2 id="section-matrix" className="text-lg font-semibold text-[#1E293B]">
              Knowns vs. Unknowns Matrix
            </h2>
          </div>
          <CopyButton
            label="Copy Matrix"
            text={formatMatrixText(matrix)}
            onError={onCopyError}
          />
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] bg-white shadow-sm">
          <table className="min-w-full divide-y divide-[#E2E8F0] text-left text-sm">
            <thead className="bg-[#F8FAFC] text-xs font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Project dimension
                </th>
                <th scope="col" className="px-4 py-3">
                  Known information
                </th>
                <th scope="col" className="px-4 py-3">
                  Unknown information
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {matrix.map((row) => (
                <tr
                  key={row.dimension}
                  className={row.relevant === false ? "bg-slate-50/60 text-[#64748B]" : ""}
                >
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-[#1E293B]">
                    <div>{row.dimension}</div>
                    {row.relevant === false && (
                      <span className="mt-0.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-[#64748B]">
                        Not applicable / optional
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs leading-relaxed text-[#1E293B]">
                    {row.known_information}
                  </td>
                  <td className="px-4 py-3 text-xs leading-relaxed text-[#64748B]">
                    {row.unknown_information}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* SECTION G: Assumption Mapping */}
      <section aria-labelledby="section-assumptions">
        <div className="mb-3 flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-[#0F766E]" />
          <h2 id="section-assumptions" className="text-lg font-semibold text-[#1E293B]">
            Assumption Mapping ({assumptions.length})
          </h2>
        </div>

        {assumptions.length === 0 ? (
          <p className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B]">
            No implicit assumptions grounded in the current request.
          </p>
        ) : (
          <div className="space-y-3">
            {assumptions.map((item) => {
              const isHigh = item.priority === "High";
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-4 shadow-sm ${
                    isHigh
                      ? "border-rose-200 bg-rose-50/25"
                      : "border-[#E2E8F0] bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#64748B]">
                      {item.id}
                    </span>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-full border px-2 py-0.5 font-medium ${
                          LEVEL_STYLES[item.impact] || LEVEL_STYLES.Medium
                        }`}
                      >
                        Impact: {item.impact}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-medium ${
                          LEVEL_STYLES[item.uncertainty] || LEVEL_STYLES.Medium
                        }`}
                      >
                        Uncertainty: {item.uncertainty}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-semibold ${
                          LEVEL_STYLES[item.priority] || LEVEL_STYLES.Medium
                        }`}
                      >
                        Priority: {item.priority}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm font-medium text-[#1E293B]">{item.assumption}</p>
                  {item.basis_quotation && (
                    <p className="mt-1 text-xs text-[#64748B]">
                      <span className="font-medium text-[#1E293B]">Grounded in phrase:</span>{" "}
                      &ldquo;{item.basis_quotation}&rdquo;
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#64748B]">
                    <span className="font-medium text-[#1E293B]">Why confirmation is needed:</span>{" "}
                    {item.reason_needs_confirmation}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
