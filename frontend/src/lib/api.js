const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const TIMEOUT_MS = 60_000;
const DEFAULT_PDF_NAME = "gbp-audit.pdf";

const MESSAGES = {
  busy: "The AI service is busy, try again in a minute",
  guest_limit: "You have used today's free audits. Come back tomorrow",
  site_limit: "All free audits for today are used up. Come back tomorrow",
  network: "Cannot reach the server. Is the backend running?",
  timeout: "This took longer than 60 seconds. Please try again",
  validation: "Some details were not accepted. Check the form and try again",
  server: "Something went wrong, please try again",
};

export class ApiError extends Error {
  constructor(kind, fieldErrors = {}) {
    super(MESSAGES[kind]);
    this.name = "ApiError";
    this.kind = kind;
    this.fieldErrors = fieldErrors;
  }
}

/** Turns FastAPI's 422 body into { fieldName: message }. */
export function parseFieldErrors(body) {
  const errors = {};
  if (!Array.isArray(body?.detail)) return errors;
  for (const { loc, msg } of body.detail) {
    const name = Array.isArray(loc) && loc[0] === "body" ? loc[1] : undefined;
    if (typeof name === "string" && !errors[name]) errors[name] = msg;
  }
  return errors;
}

export function filenameFromDisposition(header) {
  const match = /filename="([^"]+)"|filename=([^;]+)/i.exec(header ?? "");
  return (match?.[1] ?? match?.[2])?.trim() || DEFAULT_PDF_NAME;
}

// An unhandled backend crash has no CORS headers, so the browser reports it as a network
// failure. A quick health check tells "server is down" apart from "server had an error".
async function isBackendUp() {
  try {
    return (await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(3000) })).ok;
  } catch {
    return false;
  }
}

async function post(path, body, readBody) {
  const signal = AbortSignal.timeout(TIMEOUT_MS); // covers the response body too
  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (response.ok) return await readBody(response);
    if (response.status === 429) {
      // Our own daily limits send a code; a busy AI service does not.
      const code = (await response.json().catch(() => null))?.detail?.code;
      throw new ApiError(code === "guest_limit" || code === "site_limit" ? code : "busy");
    }
    if (response.status === 422) {
      throw new ApiError("validation", parseFieldErrors(await response.json().catch(() => null)));
    }
    throw new ApiError("server");
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (signal.aborted) throw new ApiError("timeout");
    if (error instanceof TypeError) throw new ApiError((await isBackendUp()) ? "server" : "network");
    throw new ApiError("server");
  }
}

export function createAudit(payload) {
  return post("/audit", payload, (response) => response.json());
}

export function fetchReportPdf(report) {
  return post("/report/pdf", report, async (response) => ({
    blob: await response.blob(),
    filename: filenameFromDisposition(response.headers.get("Content-Disposition")),
  }));
}
