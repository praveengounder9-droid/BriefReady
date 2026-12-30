import { useEffect, useRef, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import {
  analyseProjectRequest,
  checkHealth,
  generateUpdatedBrief,
} from "./api/client";
import DeliverablesSection from "./components/DeliverablesSection";
import InfoModal from "./components/InfoModal";
import MatrixAndAssumptions from "./components/MatrixAndAssumptions";
import Navbar from "./components/Navbar";
import OverviewAndOriginal from "./components/OverviewAndOriginal";
import ProjectBriefSection from "./components/ProjectBriefSection";
import QuestionnaireSection from "./components/QuestionnaireSection";
import RequestInput from "./components/RequestInput";
import RequirementSections from "./components/RequirementSections";

const QUICK_NAV = [
  { id: "section-overview", label: "Overview" },
  { id: "section-confirmed", label: "Confirmed" },
  { id: "section-unclear", label: "Unclear" },
  { id: "section-missing", label: "Missing" },
  { id: "section-matrix", label: "Matrix" },
  { id: "section-assumptions", label: "Assumptions" },
  { id: "section-questionnaire", label: "Questionnaire" },
  { id: "section-deliverables", label: "Deliverables" },
  { id: "section-brief", label: "Project Brief" },
];

export default function App() {
  const [requestText, setRequestText] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [analyseError, setAnalyseError] = useState("");

  const [isUpdating, setIsUpdating] = useState(false);
  const [updateError, setUpdateError] = useState("");

  const [backendHealth, setBackendHealth] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const [clipboardError, setClipboardError] = useState("");

  const resultsRef = useRef(null);

  useEffect(() => {
    let active = true;
    checkHealth()
      .then((health) => {
        if (active) setBackendHealth(health);
      })
      .catch(() => {
        // Keep null if health check fails; request submission will report network details
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleAnalyse(cleanedText) {
    if (isAnalysing) return;
    setIsAnalysing(true);
    setAnalyseError("");
    setUpdateError("");

    try {
      const result = await analyseProjectRequest(cleanedText);
      setAnalysis(result);
      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (err) {
      setAnalyseError(err.message || "Failed to analyse the project request.");
    } finally {
      setIsAnalysing(false);
    }
  }

  async function handleRegenerateBrief() {
    if (!analysis || isUpdating) return;
    setIsUpdating(true);
    setUpdateError("");

    const clientAnswers = (analysis.questionnaire || []).map((q) => ({
      question_id: q.id,
      question: q.question,
      related_requirement: q.related_requirement,
      priority: q.priority,
      answer: q.answer || "",
    }));

    try {
      const updated = await generateUpdatedBrief({
        originalRequest: analysis.original_request,
        previousAnalysis: analysis,
        clientAnswers,
      });
      setAnalysis(updated);
      document
        .getElementById("section-brief")
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      setUpdateError(err.message || "Failed to generate updated brief.");
    } finally {
      setIsUpdating(false);
    }
  }

  function handleNewAnalysis() {
    setRequestText("");
    setAnalysis(null);
    setAnalyseError("");
    setUpdateError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleUpdateConfirmed(id, fields) {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            confirmed_decisions: prev.confirmed_decisions.map((item) =>
              item.id === id ? { ...item, ...fields } : item
            ),
          }
        : prev
    );
  }

  function handleUpdateUnclear(id, fields) {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            unclear_information: prev.unclear_information.map((item) =>
              item.id === id ? { ...item, ...fields } : item
            ),
          }
        : prev
    );
  }

  function handleEditQuestion(id, newQuestionText) {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            questionnaire: prev.questionnaire.map((q) =>
              q.id === id ? { ...q, question: newQuestionText } : q
            ),
          }
        : prev
    );
  }

  function handleAnswerChange(id, answerText) {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            questionnaire: prev.questionnaire.map((q) =>
              q.id === id ? { ...q, answer: answerText } : q
            ),
          }
        : prev
    );
  }

  function handleToggleDeliverable(category, id) {
    const key = category === "confirmed" ? "confirmed_deliverables" : "pending_deliverables";
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            [key]: prev[key].map((d) =>
              d.id === id ? { ...d, completed: !d.completed, user_modified: true } : d
            ),
          }
        : prev
    );
  }

  function handleEditDeliverable(category, id, newText) {
    const key = category === "confirmed" ? "confirmed_deliverables" : "pending_deliverables";
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            [key]: prev[key].map((d) =>
              d.id === id ? { ...d, text: newText, user_modified: true } : d
            ),
          }
        : prev
    );
  }

  function handleRemoveDeliverable(category, id) {
    const key = category === "confirmed" ? "confirmed_deliverables" : "pending_deliverables";
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            [key]: prev[key].filter((d) => d.id !== id),
          }
        : prev
    );
  }

  function handleAddDeliverable(category, text) {
    const key = category === "confirmed" ? "confirmed_deliverables" : "pending_deliverables";
    const prefix = category === "confirmed" ? "DEL-C" : "DEL-P";
    const newItem = {
      id: `${prefix}-${Date.now()}`,
      text,
      completed: false,
      category,
      supporting_quotation:
        category === "confirmed" ? "Added manually by project owner" : null,
      user_modified: true,
    };
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            [key]: [...prev[key], newItem],
          }
        : prev
    );
  }

  function handleUpdateBriefSection(sectionKey, updatedValue) {
    setAnalysis((prev) =>
      prev
        ? {
            ...prev,
            project_brief: {
              ...prev.project_brief,
              [sectionKey]: updatedValue,
            },
          }
        : prev
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B]">
      <Navbar
        onOpenModal={setModalMode}
        onNewAnalysis={handleNewAnalysis}
        hasResults={Boolean(analysis)}
      />

      <InfoModal mode={modalMode} onClose={() => setModalMode(null)} />

      {clipboardError && (
        <div className="fixed bottom-4 right-4 z-40 flex max-w-sm items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 shadow-md">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span className="flex-1">{clipboardError}</span>
          <button
            type="button"
            onClick={() => setClipboardError("")}
            className="text-amber-700 hover:text-amber-950"
            aria-label="Dismiss message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <main>
        <RequestInput
          value={requestText}
          onChange={setRequestText}
          onSubmit={handleAnalyse}
          isLoading={isAnalysing}
          error={analyseError}
          maxLength={backendHealth?.max_input_length || 15000}
          backendHealth={backendHealth}
        />

        {analysis && (
          <div
            id="analysis-results"
            ref={resultsRef}
            className="mx-auto max-w-6xl space-y-10 border-t border-[#E2E8F0] px-4 pb-16 pt-8 sm:px-6"
          >
            {/* Subtle Section Quick Jump Bar */}
            <nav
              aria-label="Results sections"
              className="flex gap-1.5 overflow-x-auto pb-1"
            >
              {QUICK_NAV.map((item) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="whitespace-nowrap rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#64748B] transition-colors hover:border-[#2563EB]/40 hover:text-[#2563EB]"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <OverviewAndOriginal analysis={analysis} />

            <RequirementSections
              confirmedDecisions={analysis.confirmed_decisions}
              unclearInformation={analysis.unclear_information}
              missingDecisions={analysis.missing_decisions}
              onUpdateConfirmed={handleUpdateConfirmed}
              onUpdateUnclear={handleUpdateUnclear}
              onCopyError={setClipboardError}
            />

            <MatrixAndAssumptions
              matrix={analysis.knowns_unknowns_matrix}
              assumptions={analysis.assumptions}
              onCopyError={setClipboardError}
            />

            <QuestionnaireSection
              questionnaire={analysis.questionnaire}
              resolutionNotes={analysis.resolution_notes}
              onEditQuestion={handleEditQuestion}
              onAnswerChange={handleAnswerChange}
              onRegenerateBrief={handleRegenerateBrief}
              isUpdating={isUpdating}
              updateError={updateError}
              onCopyError={setClipboardError}
            />

            <DeliverablesSection
              confirmedDeliverables={analysis.confirmed_deliverables}
              pendingDeliverables={analysis.pending_deliverables}
              onToggle={handleToggleDeliverable}
              onEdit={handleEditDeliverable}
              onRemove={handleRemoveDeliverable}
              onAdd={handleAddDeliverable}
              onCopyError={setClipboardError}
            />

            <ProjectBriefSection
              projectBrief={analysis.project_brief}
              onUpdateSection={handleUpdateBriefSection}
              onCopyError={setClipboardError}
            />
          </div>
        )}
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white py-5 text-center text-xs text-[#64748B]">
        BriefReady — Evidence-based project requirement analysis and brief generation.
      </footer>
    </div>
  );
}
