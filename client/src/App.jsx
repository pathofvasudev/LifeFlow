import { useCallback, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api.js";
import Auth from "./Auth.jsx";
import Dashboard from "./Dashboard.jsx";
import Projects from "./Projects.jsx";
import Tasks from "./Tasks.jsx";
import Analytics from "./Analytics.jsx";
import { btn, btnSm } from "./ui.jsx";

const PAGES = { dashboard: Dashboard, projects: Projects, tasks: Tasks, analytics: Analytics };
const readRoute = () => (location.hash.slice(1) in PAGES ? location.hash.slice(1) : "dashboard");

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());
  const [route, setRoute] = useState(readRoute);
  const [menu, setMenu] = useState(false);
  const [data, setData] = useState({ projects: [], tasks: [] });
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");

  const logout = useCallback(() => { setToken(null); setUser(null); setLoaded(false); setData({ projects: [], tasks: [] }); }, []);

  useEffect(() => {
    const h = () => setRoute(readRoute());
    window.addEventListener("hashchange", h);
    window.addEventListener("lf-logout", logout); // fired by api.js on 401
    return () => { window.removeEventListener("hashchange", h); window.removeEventListener("lf-logout", logout); };
  }, [logout]);

  useEffect(() => {
    if (!getToken()) return;
    api("/auth/me").then(setUser).catch(() => {}).finally(() => setBooting(false));
  }, []);

  const reload = useCallback(async () => {
    try {
      const [projects, tasks] = await Promise.all([api("/projects"), api("/tasks")]);
      setData({ projects, tasks });
      setErr("");
    } catch (e) {
      setErr(e.message);
    }
    setLoaded(true);
  }, []);
  useEffect(() => { if (user) reload(); }, [user, reload]);

  if (booting) return <p className="p-8 text-muted">Loading…</p>;
  if (!user) return <Auth onAuth={(u) => { setUser(u); location.hash = "dashboard"; }} />;

  const Page = PAGES[route];
  return (
    <div className="min-h-screen md:flex">
      {menu && <div className="fixed inset-0 z-30 bg-forest/50 md:hidden" onClick={() => setMenu(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-40 w-60 bg-forest p-4 transition-transform md:sticky md:top-0 md:h-screen md:shrink-0 md:translate-x-0 ${menu ? "" : "-translate-x-full"}`}>
        <div className="mb-8 flex items-center gap-2 px-2 pt-1 font-display text-xl font-extrabold tracking-tight text-white"><span className="h-2 w-2 rounded-full bg-gold" />LifeFlow</div>
        <nav className="space-y-1" aria-label="Main">
          {Object.keys(PAGES).map((p) => (
            <a key={p} href={"#" + p} onClick={() => setMenu(false)} aria-current={p === route ? "page" : undefined}
              className={`block rounded-md border-l-2 px-3 py-2 text-sm font-medium capitalize transition-colors ${p === route ? "border-gold bg-white/10 text-white" : "border-transparent text-white/70 hover:bg-white/5 hover:text-white"}`}>{p}</a>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex h-14 items-center justify-between border-b border-line bg-white px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button className="-ml-1 rounded p-1.5 text-xl leading-none text-ink hover:bg-ivory md:hidden" aria-label="Open menu" onClick={() => setMenu(true)}>☰</button>
            <h1 className="text-lg font-bold capitalize text-forest">{route}</h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{user.name}</span>
            <button className={btn + " " + btnSm} onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-6">
          {err && <p role="alert" className="mb-4 rounded bg-danger/10 px-3 py-2 text-sm text-danger">{err} <button className="underline" onClick={reload}>Retry</button></p>}
          {!loaded ? <p className="text-muted">Loading…</p> : <Page {...data} reload={reload} />}
        </main>
      </div>
    </div>
  );
}
