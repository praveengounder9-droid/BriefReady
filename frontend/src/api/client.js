const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/+$/, "");

function buildUrl(path) {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

async function parseErrorResponse(response) {
  try {
    const data = await response.json();
    if (data && typeof data.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (data && Array.isArray(data.detail)) {
      return data.detail.map((item) => item.msg || JSON.stringify(item)).join("; ");
    }
  } catch {
    // Fallback to status text below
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

  try {
    return await response.json();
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
