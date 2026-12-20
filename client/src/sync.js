// Keeps the { projects, tasks } snapshot consistent. Framework-free so ordering rules can be tested directly.
//   version: bumped by every local change, so a fetch that started earlier is discarded (it may predate the change).
//   session: bumped on logout, so nothing belonging to a previous account is ever applied.
export const EMPTY = { projects: [], tasks: [] };

// Apply one confirmed server write. Upsert by _id (never duplicates); new items go first, like the API's newest-first order.
export function applyChange(data, kind, { saved, removedId }) {
  if (removedId) {
    const next = { ...data, [kind]: data[kind].filter((x) => x._id !== removedId) };
    if (kind === "projects") next.tasks = data.tasks.filter((t) => t.projectId !== removedId); // server cascades too
    return next;
  }
  const exists = data[kind].some((x) => x._id === saved._id);
  return { ...data, [kind]: exists ? data[kind].map((x) => (x._id === saved._id ? saved : x)) : [saved, ...data[kind]] };
}

export function createSync({ api, onChange, now = Date.now }) {
  let state = { data: EMPTY, loaded: false, refreshing: false, error: "" };
  let version = 0, session = 0, inflight = null, lastStart = -Infinity;
  const set = (patch) => { state = { ...state, ...patch }; onChange(state); };

  // Resolves when fresh data is applied or the attempt fails; never rejects. Concurrent calls share one request.
  // minAge skips the request if one started that recently (used for app resume).
  function refresh({ minAge = 0 } = {}) {
    if (inflight) return inflight;
    if (minAge && now() - lastStart < minAge) return Promise.resolve();
    const mine = version;
    lastStart = now();
    set({ refreshing: true });
    const request = Promise.all([api("/projects"), api("/tasks")]).then(
      ([projects, tasks]) => { if (mine === version) set({ data: { projects, tasks }, loaded: true, refreshing: false, error: "" }); },
      (e) => { if (mine === version) set({ refreshing: false, error: e.message }); }, // keep the data already shown
    ).finally(() => { if (inflight === request) inflight = null; });
    return (inflight = request);
  }

  const invalidate = () => { version++; inflight = null; };

  // Create (no id), update (id) or delete. Throws on failure so forms can show the message.
  async function write(kind, method, id, body) {
    const owner = session;
    let result;
    try {
      result = await api(`/${kind}${id ? "/" + id : ""}`, { method, body });
    } catch (e) {
      // "not found" means it changed elsewhere, and a timeout may still have saved: re-read the truth.
      if (owner === session && /not found|took too long/i.test(e.message)) { invalidate(); refresh(); }
      throw e;
    }
    if (owner !== session) return;
    invalidate();
    set({ data: applyChange(state.data, kind, method === "DELETE" ? { removedId: id } : { saved: result }) });
    refresh(); // background reconcile; the UI is already correct
  }

  function reset() {
    session++;
    invalidate();
    lastStart = -Infinity;
    set({ data: EMPTY, loaded: false, refreshing: false, error: "" });
  }

  return { refresh, write, reset, get: () => state };
}
