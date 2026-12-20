import { useCallback, useEffect, useState } from "react";
import { App as NativeApp } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { api, getToken, setToken } from "./api.js";
import { createSync } from "./sync.js";
import { PullIndicator, RefreshIcon, usePullToRefresh } from "./pull.jsx";
import Auth from "./Auth.jsx";
import Dashboard from "./Dashboard.jsx";
import Projects from "./Projects.jsx";
import Tasks from "./Tasks.jsx";
import Analytics from "./Analytics.jsx";
import { btn, btnPrimary, btnSm, card } from "./ui.jsx";

const PAGES = { dashboard: Dashboard, projects: Projects, tasks: Tasks, analytics: Analytics };
const readRoute = () => (location.hash.slice(1) in PAGES ? location.hash.slice(1) : "dashboard");
const isNative = Capacitor.isNativePlatform();
const RESUME_MIN_AGE_MS = 5000; // quick app switches don't re-request

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(!!getToken());
  const [route, setRoute] = useState(readRoute);
  const [menu, setMenu] = useState(false);
  const [snapshot, setSnapshot] = useState(null);
  const [sync] = useState(() => createSync({ api, onChange: setSnapshot }));
  const { data, loaded, refreshing, error } = snapshot ?? sync.get();

  const logout = useCallback(() => { setToken(null); setUser(null); sync.reset(); }, [sync]);

  useEffect(() => {
    const h = () => setRoute(readRoute());
    window.addEventListener("hashchange", h);
    window.addEventListener("lf-logout", logout); // fired by api.js on 401
    return () => { window.removeEventListener("hashchange", h); window.removeEventListener("lf-logout", logout); };
  }, [logout]);

  // Restore the saved session. A failure that keeps the token (offline, timeout, server error) shows Retry,
  // not Login; a 401 has already cleared the token in api.js, which falls through to Login.
  const [bootErr, setBootErr] = useState("");
  const restore = useCallback(() => {
    if (!getToken()) return;
    setBooting(true);
    setBootErr("");
    api("/auth/me").then(setUser).catch((e) => setBootErr(e.message)).finally(() => setBooting(false));
  }, []);
  useEffect(() => { restore(); }, [restore]);

  useEffect(() => { if (user) sync.refresh(); }, [user, sync]);

  // Android: re-read when the user comes back to the app.
  useEffect(() => {
    if (!user || !isNative) return;
    const handle = NativeApp.addListener("appStateChange", ({ isActive }) => { if (isActive) sync.refresh({ minAge: RESUME_MIN_AGE_MS }); });
    return () => { handle.then((h) => h.remove()); };
  }, [user, sync]);

  const { pull, armed } = usePullToRefresh({ enabled: isNative && !!user, blocked: menu, onRefresh: sync.refresh });

  if (booting) return <p className="p-8 text-muted">Loading…</p>;
  if (!user && bootErr && getToken()) return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className={card + " w-full max-w-sm space-y-4 p-6 text-center"}>
        <h1 className="text-xl font-extrabold text-forest">Can’t connect to LifeFlow</h1>
        <p role="alert" className="text-sm text-muted">{bootErr}. You’re still signed in — check your connection and try again.</p>
        <div className="flex justify-center gap-2">
          <button className={btnPrimary} onClick={restore}>Retry</button>
          <button className={btn} onClick={() => { logout(); setBootErr(""); }}>Log out</button>
        </div>
      </div>
    </main>
  );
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
        {isNative && <PullIndicator pull={pull} armed={armed} refreshing={refreshing && loaded} />}
        <header className="flex h-14 items-center justify-between border-b border-line bg-white px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button className="-ml-1 rounded p-1.5 text-xl leading-none text-ink hover:bg-ivory md:hidden" aria-label="Open menu" onClick={() => setMenu(true)}>☰</button>
            <h1 className="text-lg font-bold capitalize text-forest">{route}</h1>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{user.name}</span>
            <button className="flex h-11 w-11 items-center justify-center rounded-full text-forest hover:bg-ivory disabled:opacity-60" aria-label={refreshing ? "Refreshing" : "Refresh data"} title="Refresh data" aria-busy={refreshing} disabled={refreshing} onClick={() => sync.refresh()}>
              <RefreshIcon spin={refreshing} />
            </button>
            <button className={btn + " " + btnSm} onClick={logout}>Log out</button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-6">
          {error && (
            <p role="alert" className="mb-4 rounded bg-danger/10 px-3 py-2 text-sm text-danger">
              {loaded ? "Couldn’t refresh" : "Couldn’t load your data"}: {error}.{loaded && " Showing the last loaded data."}{" "}
              <button className="font-medium underline" onClick={() => sync.refresh()}>Retry</button>
            </p>
          )}
          {loaded ? <Page {...data} write={sync.write} /> : !error && <p className="text-muted">Loading…</p>}
        </main>
      </div>
    </div>
  );
}
