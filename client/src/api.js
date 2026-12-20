const KEY = "lf_token";
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

// Empty on the web (same-origin /api via proxy or rewrite); the Android build sets it, see .env.android.
const BASE = import.meta.env.VITE_API_BASE || "";
const TIMEOUT_MS = 15000;

// Backend envelope: { data } on success, { error } on failure.
export async function api(path, { method = "GET", body } = {}) {
  let res, json;
  try {
    res = await fetch(BASE + "/api" + path, {
      method,
      headers: { "Content-Type": "application/json", ...(getToken() && { Authorization: "Bearer " + getToken() }) },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS), // also covers reading the response body
    });
    json = await res.json().catch((e) => {
      if (e.name === "TimeoutError") throw e;
      return null; // not JSON, e.g. a gateway error page
    });
  } catch (e) {
    throw new Error(e.name === "TimeoutError" ? "The server took too long to respond" : "Cannot reach the server");
  }
  if (res.status === 401 && getToken()) {
    setToken(null);
    window.dispatchEvent(new Event("lf-logout")); // expired/invalid token -> back to login
  }
  if (!res.ok) throw new Error(json?.error || "Request failed");
  if (!json) throw new Error("Unexpected response from the server");
  return json.data;
}
