const API_URL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000").replace(/\/+$/, "");
const TIMEOUT_MS = 60_000;
const LIMIT_CODES = ["guest_limit", "user_limit", "site_limit"];
const DEFAULT_PDF_NAME = "gbp-audit.pdf";

const MESSAGES = {
  busy: "The AI service is busy, try again in a minute",
  guest_limit: "You have used today's free audits. Come back tomorrow",
  user_limit: "You have used all of today's audits. Come back tomorrow",
  site_limit: "All free audits for today are used up. Come back tomorrow",
  network: "Cannot reach the server. Is the backend running?",
  timeout: "This took longer than 60 seconds. Please try again",
  validation: "Some details were not accepted. Check the form and try again",
  session: "Your sign-in has expired. Sign in again",
  not_found: "This audit was not found",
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

async function request(method, path, { body, getToken, read }) {
  const signal = AbortSignal.timeout(TIMEOUT_MS); // covers the response body too
  try {
    const token = await getToken?.(); // null for guests
    const headers = {};
    if (body) headers["Content-Type"] = "application/json";
    if (token) headers.Authorization = `Bearer ${token}`;
    const response = await fetch(`${API_URL}${path}`, { method, headers, body: body && JSON.stringify(body), signal });
    if (response.ok) return await read?.(response);
    if (response.status === 401) throw new ApiError("session");
    if (response.status === 404) throw new ApiError("not_found");
    if (response.status === 429) {
      // Our own daily limits send a code; a busy AI service does not.
      const code = (await response.json().catch(() => null))?.detail?.code;
      throw new ApiError(LIMIT_CODES.includes(code) ? code : "busy");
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

const readJson = (response) => response.json();

/** Resolves to the report, plus the saved audit's id when the user is signed in. */
export function createAudit(payload, getToken) {
  return request("POST", "/audit", {
    body: payload,
    getToken,
    read: async (response) => ({ report: await response.json(), savedId: response.headers.get("X-Audit-Id") }),
  });
}

export function fetchReportPdf(report) {
  return request("POST", "/report/pdf", {
    body: report,
    read: async (response) => ({
      blob: await response.blob(),
      filename: filenameFromDisposition(response.headers.get("Content-Disposition")),
    }),
  });
}

export const listAudits = (getToken, offset) => request("GET", `/audits?offset=${offset}`, { getToken, read: readJson });
export const fetchAudit = (getToken, id) => request("GET", `/audits/${encodeURIComponent(id)}`, { getToken, read: readJson });
export const deleteAudit = (getToken, id) => request("DELETE", `/audits/${encodeURIComponent(id)}`, { getToken });
export const deleteAllAudits = (getToken) => request("DELETE", "/audits", { getToken });
