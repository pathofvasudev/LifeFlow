import { useState } from "react";
import { api, setToken } from "./api.js";
import { btnPrimary, Field, input } from "./ui.jsx";

export default function Auth({ onAuth }) {
  const [register, setRegister] = useState(false);
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const body = register ? f : { email: f.email, password: f.password };
      const { token, user } = await api(register ? "/auth/register" : "/auth/login", { method: "POST", body });
      setToken(token);
      onAuth(user);
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <section className="bg-forest px-6 py-8 text-white md:flex md:flex-col md:justify-between md:p-12">
        <div className="flex items-center gap-2 font-display text-2xl font-extrabold tracking-tight"><span className="h-2.5 w-2.5 rounded-full bg-gold" />LifeFlow</div>
        <div className="hidden md:block">
          <h2 className="font-display text-4xl font-extrabold leading-tight tracking-tight">Plan projects.<br />Finish tasks.<br />Stay in flow.</h2>
          <div className="mt-5 h-0.5 w-12 bg-gold" />
          <p className="mt-5 max-w-xs text-sm text-white/70">Projects, tasks and deadlines in one calm workspace.</p>
        </div>
        <p className="hidden text-xs text-white/50 md:block">© LifeFlow</p>
      </section>
      <section className="flex items-start justify-center px-4 py-8 md:items-center md:p-12">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-lg border border-line bg-white p-6 shadow-[0_1px_2px_rgba(23,61,50,0.05)] md:border-0 md:bg-transparent md:p-0 md:shadow-none">
          <div>
            <h1 className="text-2xl font-extrabold text-forest">{register ? "Create your account" : "Welcome back"}</h1>
            <p className="mt-1 text-sm text-muted">{register ? "Start organising your work in a minute." : "Sign in to continue to LifeFlow."}</p>
          </div>
          {register && <Field label="Name"><input className={input} value={f.name} onChange={set("name")} required autoComplete="name" /></Field>}
          <Field label="Email"><input className={input} type="email" value={f.email} onChange={set("email")} required autoComplete="email" /></Field>
          <Field label="Password">
            <input className={input} type="password" value={f.password} onChange={set("password")} required minLength={register ? 8 : undefined} autoComplete={register ? "new-password" : "current-password"} />
            {register && <span className="mt-1 block text-xs font-normal text-muted">At least 8 characters</span>}
          </Field>
          {err && <p role="alert" className="rounded bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
          <button className={btnPrimary + " w-full !py-2.5"} disabled={busy}>{busy ? "Please wait…" : register ? "Create account" : "Sign in"}</button>
          <button type="button" className="w-full text-sm font-medium text-royal hover:underline" onClick={() => { setRegister(!register); setErr(""); }}>
            {register ? "Already have an account? Sign in" : "No account? Register"}
          </button>
        </form>
      </section>
    </main>
  );
}
