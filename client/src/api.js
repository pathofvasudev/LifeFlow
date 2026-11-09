const KEY = "lf_token";
export const getToken = () => localStorage.getItem(KEY);
export const setToken = (t) => (t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY));

// Backend envelope: { data } on success, { error } on failure.
export async function api(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch("/api" + path, {
      method,
      headers: { "Content-Type": "application/json", ...(getToken() && { Authorization: "Bearer " + getToken() }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server");
  }
  const json = await res.json().catch(() => ({}));
  if (res.status === 401 && getToken()) {
    setToken(null);
    window.dispatchEvent(new Event("lf-logout")); // expired/invalid token -> back to login
  }
  if (!res.ok) throw new Error(json.error || "Request failed");
  return json.data;
}
