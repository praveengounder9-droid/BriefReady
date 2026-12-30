import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";

const SAMPLE_REQUESTS = [
  {
    label: "Vague website request",
    text: "Build a modern website quickly.",
  },
  {
    label: "E-commerce with deadline",
    text: "Create an e-commerce website with product listings, shopping cart and online payment. Deliver it by 30 March. The client will provide product images.",
  },
  {
    label: "Student mobile app",
    text: "Develop a mobile application for students to track attendance and view their academic performance. It should be simple and easy to use.",
  },
];

const LOADING_MESSAGES = [
  "Analysing your project request...",
  "Extracting requirements...",
  "Identifying missing decisions...",
  "Preparing your project brief...",
];

export default function RequestInput({
  value,
  onChange,
  onSubmit,
  isLoading,
  error,
  maxLength = 15000,
  backendHealth,
}) {
  const [stageIndex, setStageIndex] = useState(0);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (!isLoading) {
      setStageIndex(0);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isLoading]);

  function handleFormSubmit(e) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setValidationError("Please paste a project request before clicking Analyse.");
      return;
    }
    if (trimmed.length > maxLength) {
      setValidationError(
        `Project request exceeds the maximum limit of ${maxLength.toLocaleString()} characters.`
      );
      return;
    }
    setValidationError("");
    onSubmit(trimmed);
  }

  const charCount = value.length;
  const overLimit = charCount > maxLength;

  return (
    <section id="top" className="mx-auto max-w-4xl px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-[#1E293B] sm:text-4xl">
          Turn unclear requests into clear project briefs.
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-[#64748B] sm:text-lg">
          Identify missing requirements, clarify client expectations and create structured project
          briefs with AI.
        </p>
      </div>

      {backendHealth && !backendHealth.gemini_configured && (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Backend Configuration Error</p>
            <p className="mt-0.5 text-red-700">{backendHealth.message}</p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleFormSubmit}
        className="mt-8 rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="project-request-input"
            className="block text-sm font-semibold text-[#1E293B]"
          >
            Paste your project request
          </label>
          <span
            className={`text-xs ${overLimit ? "font-semibold text-red-600" : "text-[#64748B]"}`}
          >
            {charCount.toLocaleString()} / {maxLength.toLocaleString()} characters
          </span>
        </div>

        <textarea
          id="project-request-input"
          rows={6}
          value={value}
          disabled={isLoading}
          onChange={(e) => {
            onChange(e.target.value);
            if (validationError) setValidationError("");
          }}
          placeholder="Example: Build a modern website for a restaurant with online table booking. Make it simple and complete as soon as possible..."
          className="mt-2.5 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-sm leading-relaxed text-[#1E293B] placeholder-[#64748B]/75 transition-colors focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-[#64748B]">Try an example:</span>
          {SAMPLE_REQUESTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              disabled={isLoading}
              onClick={() => {
                onChange(sample.text);
                setValidationError("");
              }}
              className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#64748B] transition-colors hover:border-[#2563EB]/40 hover:text-[#2563EB] disabled:opacity-50"
            >
              {sample.label}
            </button>
          ))}
        </div>

        {(validationError || error) && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{validationError || error}</span>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#64748B]">
            Analysed via backend Gemini API. Never paste passwords or sensitive personal data.
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:bg-blue-400"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>{LOADING_MESSAGES[stageIndex]}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                <span>Analyse Project Request</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
