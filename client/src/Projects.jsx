import { useState } from "react";
import { api } from "./api.js";
import { Badge, Bar, btn, btnDangerGhost, btnPrimary, btnSm, card, day, Empty, Field, fmt, FormModal, input, progress, PROJECT_STATUS } from "./ui.jsx";

function ProjectForm({ project, onClose, reload }) {
  const [f, setF] = useState({ title: project.title ?? "", description: project.description ?? "", status: project.status ?? "Planning", deadline: day(project.deadline) });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <FormModal title={project._id ? "Edit project" : "New project"} onClose={onClose}
      onSubmit={async () => {
        await api(project._id ? `/projects/${project._id}` : "/projects", { method: project._id ? "PUT" : "POST", body: { ...f, deadline: f.deadline || null } });
        await reload();
      }}>
      <Field label="Title"><input className={input} value={f.title} onChange={set("title")} required /></Field>
      <Field label="Description"><textarea className={input} rows={3} value={f.description} onChange={set("description")} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Status"><select className={input} value={f.status} onChange={set("status")}>{PROJECT_STATUS.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Deadline"><input className={input} type="date" value={f.deadline} onChange={set("deadline")} /></Field>
      </div>
    </FormModal>
  );
}

export default function Projects({ projects, tasks, reload }) {
  const [edit, setEdit] = useState(null); // {} = new project
  const [del, setDel] = useState(null);

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><button className={btnPrimary} onClick={() => setEdit({})}>New project</button></div>
      {projects.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const { done, total, pct } = progress(p, tasks);
            return (
              <article key={p._id} className={card + " flex flex-col gap-3 p-5"}>
                <div className="flex items-start justify-between gap-3"><h2 className="text-base font-bold text-forest">{p.title}</h2><Badge>{p.status}</Badge></div>
                <p className="line-clamp-2 min-h-[2.5rem] text-sm text-muted">{p.description || "No description"}</p>
                <div className="text-xs text-muted">Deadline <span className="font-medium text-ink">{fmt(p.deadline)}</span></div>
                <div>
                  <div className="mb-1.5 flex justify-between text-xs text-muted"><span>{done}/{total} tasks done</span><span className="font-medium text-ink">{pct}%</span></div>
                  <Bar pct={pct} />
                </div>
                <div className="mt-auto flex gap-2 border-t border-line pt-3">
                  <button className={btn + " " + btnSm} onClick={() => setEdit(p)}>Edit</button>
                  <button className={btnDangerGhost + " " + btnSm} onClick={() => setDel(p)}>Delete</button>
                </div>
              </article>
            );
          })}
        </div>
      ) : <Empty>No projects yet. Create your first one.</Empty>}
      {edit && <ProjectForm project={edit} onClose={() => setEdit(null)} reload={reload} />}
      {del && (
        <FormModal title="Delete project?" danger submitLabel="Delete" onClose={() => setDel(null)}
          onSubmit={async () => { await api(`/projects/${del._id}`, { method: "DELETE" }); await reload(); }}>
          <p className="text-sm text-muted">“{del.title}” and its {progress(del, tasks).total} task(s) will be permanently deleted. This cannot be undone.</p>
        </FormModal>
      )}
    </div>
  );
}
