import { useState } from "react";
import { Badge, btn, btnDangerGhost, btnPrimary, btnSm, card, day, Empty, Field, fmt, FormModal, input, overdue, PRIORITY, TASK_STATUS } from "./ui.jsx";

function TaskForm({ task, projects, onClose, write }) {
  const [f, setF] = useState({ projectId: task.projectId ?? projects[0]._id, title: task.title ?? "", description: task.description ?? "", status: task.status ?? "Todo", priority: task.priority ?? "Medium", dueDate: day(task.dueDate) });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <FormModal title={task._id ? "Edit task" : "New task"} onClose={onClose}
      onSubmit={async () => {
        await write("tasks", task._id ? "PUT" : "POST", task._id, { ...f, dueDate: f.dueDate || null });
      }}>
      <Field label="Title"><input className={input} value={f.title} onChange={set("title")} required /></Field>
      <Field label="Description"><textarea className={input} rows={2} value={f.description} onChange={set("description")} /></Field>
      <Field label="Project"><select className={input} value={f.projectId} onChange={set("projectId")}>{projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}</select></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Status"><select className={input} value={f.status} onChange={set("status")}>{TASK_STATUS.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Priority"><select className={input} value={f.priority} onChange={set("priority")}>{PRIORITY.map((s) => <option key={s}>{s}</option>)}</select></Field>
      </div>
      <Field label="Due date"><input className={input} type="date" value={f.dueDate} onChange={set("dueDate")} /></Field>
    </FormModal>
  );
}

export default function Tasks({ projects, tasks, write }) {
  const [edit, setEdit] = useState(null); // {} = new task
  const [del, setDel] = useState(null);
  const [flt, setFlt] = useState({ projectId: "", status: "", priority: "" });
  const [err, setErr] = useState("");
  const setF = (k) => (e) => setFlt({ ...flt, [k]: e.target.value });
  // a filtered project can disappear on refresh (deleted elsewhere): treat it as "All projects"
  const projectFilter = projects.some((p) => p._id === flt.projectId) ? flt.projectId : "";
  const shown = tasks.filter((t) => Object.entries({ ...flt, projectId: projectFilter }).every(([k, v]) => !v || t[k] === v));
  const pname = (id) => projects.find((p) => p._id === id)?.title ?? "—";

  async function toggle(t) {
    try {
      await write("tasks", "PUT", t._id, { status: t.status === "Completed" ? "Todo" : "Completed" });
      setErr("");
    } catch (e) { setErr(e.message); }
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button className={btnPrimary} disabled={!projects.length} title={projects.length ? "" : "Create a project first"} onClick={() => setEdit({})}>New task</button>
      </div>
      <div className={card + " grid gap-3 p-3 sm:grid-cols-3"}>
        <select className={input} aria-label="Filter by project" value={projectFilter} onChange={setF("projectId")}>
          <option value="">All projects</option>{projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
        </select>
        <select className={input} aria-label="Filter by status" value={flt.status} onChange={setF("status")}>
          <option value="">All statuses</option>{TASK_STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select className={input} aria-label="Filter by priority" value={flt.priority} onChange={setF("priority")}>
          <option value="">All priorities</option>{PRIORITY.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {err && <p role="alert" className="rounded bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
      {!projects.length ? <Empty>Create a project first, then add tasks to it.</Empty>
        : !tasks.length ? <Empty>No tasks yet. Add your first task.</Empty>
        : !shown.length ? <Empty>No tasks match these filters.</Empty>
        : (
          <ul className={card + " divide-y divide-line"}>
            {shown.map((t) => (
              <li key={t._id} className="flex flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-3 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-royal" checked={t.status === "Completed"} onChange={() => toggle(t)} aria-label={`Mark “${t.title}” ${t.status === "Completed" ? "not done" : "done"}`} />
                <div className="min-w-0 flex-1 basis-[calc(100%-2.5rem)] lg:basis-48">
                  <div className={`truncate font-medium ${t.status === "Completed" ? "text-muted line-through" : ""}`}>{t.title}</div>
                  <div className="truncate text-xs text-muted">{pname(t.projectId)} · Due {fmt(t.dueDate)}</div>
                </div>
                <div className="ml-8 flex items-center gap-1.5 lg:ml-0 lg:w-[19.5rem] lg:justify-end">{overdue(t) ? <Badge>Overdue</Badge> : <span className="hidden w-[5.75rem] lg:block" />}<Badge>{t.priority}</Badge><Badge>{t.status}</Badge></div>
                <div className="ml-auto flex gap-2 lg:ml-0">
                  <button className={btn + " " + btnSm} onClick={() => setEdit(t)}>Edit</button>
                  <button className={btnDangerGhost + " " + btnSm} onClick={() => setDel(t)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      {edit && <TaskForm task={edit} projects={projects} onClose={() => setEdit(null)} write={write} />}
      {del && (
        <FormModal title="Delete task?" danger submitLabel="Delete" onClose={() => setDel(null)}
          onSubmit={() => write("tasks", "DELETE", del._id)}>
          <p className="text-sm text-muted">“{del.title}” will be permanently deleted.</p>
        </FormModal>
      )}
    </div>
  );
}
