const fromEnv = (import.meta.env.VITE_API_URL ?? "").trim().replace(/\/+$/, "");

/**
 * Dev: talk directly to the API (reliable on Windows; avoids proxy-only 404s).
 * Set VITE_API_URL to override (e.g. another machine or port).
 * Production: set VITE_API_URL to your public API, or leave empty if the UI is served from the same host as the API.
 */
const API_BASE =
  fromEnv || (import.meta.env.DEV ? "http://127.0.0.1:5000" : "");

function apiPath(path) {
  const p = path.startsWith("/") ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${p}` : p;
}

/** Use for paths like /auth/register (not full URLs). */
async function apiFetch(path, options = {}) {
  const url = apiPath(path);
  let res;
  try {
    res = await fetch(url, options);
  } catch (e) {
    if (e instanceof TypeError) {
      const root = url.split("/").slice(0, 3).join("/");
      throw new Error(
        `Browser could not reach the API (${root}). Start the backend: open a terminal, run "cd server" then "npm run dev", ` +
          `wait for the message "Server listening on port 5000", and make sure MongoDB is running. ` +
          `If you use a custom API URL, set VITE_API_URL in client/.env to match.`
      );
    }
    throw e;
  }
  return res;
}

const TOKEN_KEY = "institute_token";

export function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

export function clearAuthToken() {
  setAuthToken(null);
}

export function authHeaders() {
  const t = getStoredToken();
  return t ? { Authorization: `Bearer ${t}` } : {};
}

export function getVerificationUrl(id) {
  return apiPath(`/verify/${encodeURIComponent(id)}`);
}

function mapApiError(status, data) {
  const msg = data?.error || data?.message;
  if (status === 404 && msg === "Not found.") {
    return (
      "That address is not served by the API (404). Stop any old Node process on port 5000, then from the server folder run " +
      '"npm run dev" so the latest code loads. Open http://127.0.0.1:5000/health — you should see "instituteAuth": true. ' +
      "If your API uses another port, set VITE_API_URL in client/.env to that URL."
    );
  }
  if (msg) return msg;
  if (status >= 500) return "The server reported an error. Try again shortly; if it continues, check server logs and MongoDB.";
  if (status === 401) return "You are not signed in, or your session expired. Use Institute sign in again.";
  return `Request failed (HTTP ${status}). Try again or contact your administrator.`;
}

export async function registerInstitute({ institutionName, abbreviation, email, password }) {
  const res = await apiFetch("/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ institutionName, abbreviation, email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(mapApiError(res.status, data));
  }
  return data;
}

export async function loginInstitute({ email, password }) {
  const res = await apiFetch("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(mapApiError(res.status, data));
  }
  return data;
}

export async function fetchMe() {
  const res = await apiFetch("/auth/me", {
    headers: { ...authHeaders() },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(mapApiError(res.status, data));
  }
  return data;
}

export async function uploadDocument(file) {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch("/upload", {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(mapApiError(res.status, data));
  }
  return data;
}

/** Multiple files; field name must be `files` (same as backend). */
export async function uploadBulkDocuments(files) {
  const form = new FormData();
  for (const f of files) {
    form.append("files", f);
  }
  const res = await apiFetch("/upload/bulk", {
    method: "POST",
    headers: authHeaders(),
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(mapApiError(res.status, data));
  }
  return data;
}

export async function fetchVerification(id) {
  const trimmed = String(id || "").trim();
  const res = await apiFetch(`/verify/${encodeURIComponent(trimmed)}`);
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function verifyByUploadedFile(file) {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch("/verify/by-file", {
    method: "POST",
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function compareDocument(id, file) {
  const form = new FormData();
  form.append("file", file);
  const res = await apiFetch(`/verify/${encodeURIComponent(id)}/compare`, {
    method: "POST",
    body: form,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(mapApiError(res.status, data));
  }
  return data;
}
