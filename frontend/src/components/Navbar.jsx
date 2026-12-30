import { FileCheck2, Plus } from "lucide-react";

export default function Navbar({ onOpenModal, onNewAnalysis, hasResults }) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[#1E293B] focus:outline-none"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm">
            <FileCheck2 className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">BriefReady</span>
        </a>

        <nav className="flex items-center gap-2 sm:gap-5">
          <button
            type="button"
            onClick={() => onOpenModal("how")}
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#1E293B]"
          >
            How it works
          </button>
          <button
            type="button"
            onClick={() => onOpenModal("about")}
            className="rounded-md px-2.5 py-1.5 text-sm font-medium text-[#64748B] transition-colors hover:bg-slate-100 hover:text-[#1E293B]"
          >
            About
          </button>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-sm font-medium text-[#1E293B] transition-colors hover:border-[#2563EB]/40 hover:bg-blue-50/50 hover:text-[#2563EB]"
          >
            <Plus className="h-4 w-4" />
            <span>{hasResults ? "New Analysis" : "New Analysis"}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
