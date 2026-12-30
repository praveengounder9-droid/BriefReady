/**
 * Copy text to clipboard using the browser Clipboard API with execCommand fallback
 * and explicit permission error handling.
 */
export async function copyToClipboard(text) {
  if (!text) {
    return { ok: false, error: "Nothing to copy." };
  }

  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    } catch {
      // Fall through to legacy fallback if permissions or non-HTTPS context block Clipboard API
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    textarea.style.top = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand("copy");
    document.body.removeChild(textarea);
    if (success) {
      return { ok: true };
    }
    return {
      ok: false,
      error: "Clipboard access was denied by your browser. Please select and copy the text manually.",
    };
  } catch {
    return {
      ok: false,
      error: "Clipboard access was blocked by browser permissions. Please copy the text manually.",
    };
  }
}

export const BRIEF_SECTIONS = [
  { key: "project_overview", number: 1, title: "Project Overview" },
  { key: "project_objectives", number: 2, title: "Project Objectives" },
  { key: "scope_of_work", number: 3, title: "Scope of Work" },
  { key: "functional_requirements", number: 4, title: "Functional Requirements" },
  {
    key: "design_and_content_requirements",
    number: 5,
    title: "Design and Content Requirements",
  },
  { key: "deliverables", number: 6, title: "Deliverables" },
  { key: "responsibilities", number: 7, title: "Responsibilities" },
  { key: "timeline_and_milestones", number: 8, title: "Timeline and Milestones" },
  { key: "acceptance_criteria", number: 9, title: "Acceptance Criteria" },
  { key: "pending_decisions", number: 10, title: "Pending Decisions" },
];

export function formatQuestionnaireText(questionnaire = []) {
  if (!questionnaire.length) return "No clarification questions generated.";
  const lines = ["CLIENT CLARIFICATION QUESTIONNAIRE", ""];
  questionnaire.forEach((item, index) => {
    lines.push(`${index + 1}. [${item.priority} Priority] ${item.question}`);
    lines.push(`   Related to: ${item.related_requirement}`);
    if (item.answer && item.answer.trim()) {
      lines.push(`   Answer: ${item.answer.trim()}`);
    }
    lines.push("");
  });
  return lines.join("\n").trim();
}

export function formatDeliverablesText(confirmed = [], pending = []) {
  const lines = ["DELIVERABLES CHECKLIST", "", "A. Confirmed Deliverables"];
  if (!confirmed.length) {
    lines.push("- None explicitly confirmed yet.");
  } else {
    confirmed.forEach((d) => {
      lines.push(`- [${d.completed ? "x" : " "}] ${d.text}`);
    });
  }

  lines.push("", "B. Pending Deliverables / To Be Confirmed");
  if (!pending.length) {
    lines.push("- None.");
  } else {
    pending.forEach((d) => {
      lines.push(`- [${d.completed ? "x" : " "}] ${d.text}`);
    });
  }
  return lines.join("\n");
}

export function formatMatrixText(matrix = []) {
  const lines = [
    "KNOWNS VS. UNKNOWNS MATRIX",
    "",
    "| Project Dimension | Known Information | Unknown Information |",
    "| --- | --- | --- |",
  ];
  matrix.forEach((row) => {
    const dim = row.relevant === false ? `${row.dimension} (Not applicable)` : row.dimension;
    lines.push(
      `| ${dim.replace(/\|/g, "/")} | ${row.known_information.replace(/\|/g, "/")} | ${row.unknown_information.replace(/\|/g, "/")} |`
    );
  });
  return lines.join("\n");
}

export function formatBriefText(projectBrief = {}) {
  const lines = ["PROJECT BRIEF", "=============", ""];
  BRIEF_SECTIONS.forEach(({ key, number, title }) => {
    const value = (projectBrief[key] || "To be confirmed").trim();
    lines.push(`${number}. ${title}`);
    lines.push(value);
    lines.push("");
  });
  return lines.join("\n").trim();
}
