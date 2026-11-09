import { useEffect, useState } from "react";

const b = "inline-flex items-center justify-center rounded-md px-3.5 py-2 text-sm font-medium transition-colors disabled:opacity-50";
export const input = "w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink focus:border-royal focus:outline-none focus:ring-1 focus:ring-royal";
export const btn = `${b} border border-line bg-white text-ink hover:bg-ivory`;
export const btnPrimary = `${b} bg-forest text-white hover:bg-royal`;
export const btnDanger = `${b} bg-danger text-white hover:opacity-90`;
export const btnSm = "!px-3 !py-1.5 !text-[13px]"; // append to any button for row actions
export const btnDangerGhost = `${b} border border-danger/30 bg-white text-danger hover:bg-danger/10`;
export const card = "rounded-lg border border-line bg-white shadow-[0_1px_2px_rgba(23,61,50,0.05)]";

export const PROJECT_STATUS = ["Planning", "Active", "Completed", "Archived"];
export const TASK_STATUS = ["Todo", "In Progress", "Completed"];
export const PRIORITY = ["Low", "Medium", "High", "Urgent"];

// Status: neutral -> royal -> filled forest. Priority: neutral -> royal -> forest tint -> filled forest. Overdue is the only red.
const tones = {
  Planning: "bg-ivory text-muted ring-line", Active: "bg-royal/15 text-royal ring-royal/40", Completed: "bg-forest text-white ring-forest", Archived: "bg-ink/5 text-muted ring-transparent",
  Todo: "bg-ivory text-muted ring-line", "In Progress": "bg-gold/15 text-ink ring-gold/40",
  Low: "bg-white text-muted ring-line", Medium: "bg-royal/10 text-royal ring-royal/20", High: "bg-forest/15 text-forest ring-forest/40", Urgent: "bg-forest text-white ring-forest",
  Overdue: "bg-danger text-white ring-danger",
};
export const Badge = ({ children }) => <span className={`inline-flex w-[5.75rem] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${tones[children] || tones.Todo}`}>{children}</span>;

export const day = (d) => (d ? d.slice(0, 10) : "");
export const today = () => new Date().toLocaleDateString("en-CA"); // yyyy-mm-dd, local
export const fmt = (d) => (d ? new Date(d).toLocaleDateString(undefined, { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" }) : "—");
export const overdue = (t) => !!t.dueDate && t.status !== "Completed" && day(t.dueDate) < today();
export const progress = (p, tasks) => {
  const ts = tasks.filter((t) => t.projectId === p._id);
  const done = ts.filter((t) => t.status === "Completed").length;
  return { total: ts.length, done, pct: ts.length ? Math.round((done / ts.length) * 100) : 0 };
};

export const Bar = ({ pct }) => (
  <div className="h-2 w-full rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
    <div className="h-2 rounded-full bg-royal transition-[width]" style={{ width: pct + "%" }} />
  </div>
);

export const Empty = ({ children }) => <p className="rounded-lg border border-dashed border-line bg-white/60 p-8 text-center text-sm text-muted">{children}</p>;
export const Field = ({ label, children }) => (
  <label className="block text-sm font-medium text-ink">
    <span className="mb-1 block">{label}</span>
    {children}
  </label>
);

export function Modal({ title, onClose, children }) {
  useEffect(() => {
    const h = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-forest/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className="max-h-full w-full max-w-md overflow-y-auto rounded-lg border border-line bg-white p-5 shadow-xl">
        <h2 className="mb-4 text-lg font-semibold">{title}</h2>
        {children}
      </div>
    </div>
  );
}

// Form wrapper: handles busy + server error display; closes after a successful onSubmit.
export function FormModal({ title, onClose, onSubmit, submitLabel = "Save", danger, children }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await onSubmit();
      onClose();
    } catch (x) {
      setErr(x.message);
      setBusy(false);
    }
  }
  return (
    <Modal title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        {children}
        {err && <p role="alert" className="rounded bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className={btn} onClick={onClose}>Cancel</button>
          <button className={danger ? btnDanger : btnPrimary} disabled={busy}>{busy ? "Working…" : submitLabel}</button>
        </div>
      </form>
    </Modal>
  );
}
