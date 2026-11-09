import { Badge, Bar, card, day, Empty, fmt, overdue, progress, today } from "./ui.jsx";

const Stat = ({ label, value, warn }) => (
  <div className={card + " px-4 py-3.5"}>
    <div className="text-xs font-medium text-muted">{label}</div>
    <div className={`mt-0.5 font-display text-2xl font-bold ${warn ? "text-danger" : "text-forest"}`}>{value}</div>
  </div>
);
const H = ({ children }) => <h2 className="mb-2 text-base font-bold text-forest">{children}</h2>;

export default function Dashboard({ projects, tasks }) {
  const done = tasks.filter((t) => t.status === "Completed").length;
  const late = tasks.filter(overdue).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const name = (id) => projects.find((p) => p._id === id)?.title ?? "—";

  const upcoming = [
    ...tasks.filter((t) => t.dueDate && t.status !== "Completed" && day(t.dueDate) >= today()).map((t) => ({ id: t._id, title: t.title, date: t.dueDate, kind: "Task", sub: name(t.projectId) })),
    ...projects.filter((p) => p.deadline && !["Completed", "Archived"].includes(p.status) && day(p.deadline) >= today()).map((p) => ({ id: p._id, title: p.title, date: p.deadline, kind: "Project", sub: p.status })),
  ].sort((a, b) => day(a.date).localeCompare(day(b.date))).slice(0, 6);

  if (!projects.length && !tasks.length) return <Empty>Nothing here yet. Create a project to get started.</Empty>;

  return (
    <div className="space-y-5">
      <section className={card + " p-5"}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <div>
            <div className="text-xs font-medium text-muted">Overall completion</div>
            <div className="font-display text-4xl font-extrabold leading-tight text-forest">{pct}%</div>
          </div>
          <div className="pb-1 text-sm text-muted">{done} of {tasks.length} tasks completed</div>
        </div>
        <div className="mt-3"><Bar pct={pct} /></div>
      </section>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Projects" value={projects.length} />
        <Stat label="Tasks" value={tasks.length} />
        <Stat label="Completed" value={done} />
        <Stat label="Pending" value={tasks.length - done} />
        <div className="col-span-2 lg:col-span-1 [&>div]:h-full"><Stat label="Overdue" value={late} warn={late > 0} /></div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card + " p-5"}>
          <H>Upcoming deadlines</H>
          {upcoming.length ? (
            <ul className="divide-y divide-line">
              {upcoming.map((u) => (
                <li key={u.kind + u.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0"><span className="block truncate font-medium">{u.title}</span><span className="text-xs text-muted">{u.kind} · {u.sub}</span></span>
                  <span className="shrink-0 rounded bg-ivory px-2 py-1 text-xs font-medium text-forest">{fmt(u.date)}</span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">No upcoming deadlines.</p>}
        </section>
        <section className={card + " p-5"}>
          <H>Recent tasks</H>
          {tasks.length ? (
            <ul className="divide-y divide-line">
              {tasks.slice(0, 6).map((t) => (
                <li key={t._id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="min-w-0"><span className="block truncate font-medium">{t.title}</span><span className="text-xs text-muted">{name(t.projectId)}</span></span>
                  <span className="flex shrink-0 gap-1.5">{overdue(t) && <Badge>Overdue</Badge>}<Badge>{t.status}</Badge></span>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">No tasks yet.</p>}
        </section>
      </div>
      <section className={card + " p-5"}>
        <H>Project progress</H>
        {projects.length ? (
          <ul className="space-y-3.5">
            {projects.map((p) => {
              const { done, total, pct } = progress(p, tasks);
              return (
                <li key={p._id}>
                  <div className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate font-medium">{p.title}</span><span className="shrink-0 text-muted">{done}/{total} · {pct}%</span></div>
                  <Bar pct={pct} />
                </li>
              );
            })}
          </ul>
        ) : <p className="text-sm text-muted">No projects yet.</p>}
      </section>
    </div>
  );
}
