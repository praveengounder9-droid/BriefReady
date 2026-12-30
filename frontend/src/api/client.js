const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

function buildUrl(path) {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

function isHtmlPayload(text) {
  const trimmed = (text || "").trim().toLowerCase();
  return trimmed.startsWith("<!doctype") || trimmed.startsWith("<html");
}

async function parseErrorResponse(response) {
  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  let rawText = "";
  try {
    rawText = await response.text();
  } catch {
    return `Request failed (${response.status} ${response.statusText || "Error"}).`;
  }

  if (contentType.includes("application/json") || rawText.trim().startsWith("{")) {
    try {
      const data = JSON.parse(rawText);
      if (data && typeof data.detail === "string" && data.detail.trim()) {
        return data.detail;
      }
      if (data && Array.isArray(data.detail)) {
        return data.detail.map((item) => item.msg || JSON.stringify(item)).join("; ");
      }
    } catch {
      // Fall through to text/HTML checks
    }
  }

  if (contentType.includes("text/html") || isHtmlPayload(rawText)) {
    return "Received an unexpected HTML error page instead of an API JSON response. Verify that the backend server is running and VITE_API_BASE_URL is configured correctly.";
  }

  return `Request failed (${response.status} ${response.statusText || "Error"}).`;
}

async function requestJson(path, options = {}) {
  let response;
  try {
    response = await fetch(buildUrl(path), {
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch {
    throw new Error(
      "Network error: Could not connect to the BriefReady backend. Check that the API server is running and reachable."
    );
  }

  if (!response.ok) {
    const message = await parseErrorResponse(response);
    throw new Error(message);
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  let rawText = "";
  try {
    rawText = await response.text();
  } catch {
    throw new Error("Failed to read response from the backend server.");
  }

  if (contentType.includes("text/html") || isHtmlPayload(rawText)) {
    throw new Error(
      "Backend configuration error: Received HTML instead of JSON from the API endpoint. Ensure the FastAPI backend is serving /api/* or VITE_API_BASE_URL points to the backend service."
    );
  }

  try {
    return JSON.parse(rawText);
  } catch {
    throw new Error("Received an invalid JSON response from the backend server.");
  }
}

export function checkHealth() {
  return requestJson("/api/health", { method: "GET" });
}

export function analyseProjectRequest(projectRequest) {
  return requestJson("/api/analyse", {
    method: "POST",
    body: JSON.stringify({ project_request: projectRequest }),
  });
}

export function generateUpdatedBrief({ originalRequest, previousAnalysis, clientAnswers }) {
  return requestJson("/api/generate-brief", {
    method: "POST",
    body: JSON.stringify({
      original_request: originalRequest,
      previous_analysis: previousAnalysis,
      client_answers: clientAnswers,
    }),
  });
}
