import { useState } from "react";
import { Bar as RBar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Bar, card, Empty, overdue, PRIORITY, progress, TASK_STATUS } from "./ui.jsx";

// Brand palette (see index.css): forest, royal, gold, line, muted, ink
const C = { forest: "#173D32", royal: "#28604C", sage: "#B7C4BC", gold: "#B49A59", line: "#E4E7E1", muted: "#737A74", ink: "#252A27" };
const STATUS_COLOR = { Todo: C.sage, "In Progress": "#6F9B88", Completed: C.forest }; // forest -> royal tint -> sage
const text = { fill: C.muted, fontSize: 12, fontFamily: "Inter, sans-serif" };
const tooltip = { contentStyle: { border: `1px solid ${C.line}`, borderRadius: 8, boxShadow: "none", fontSize: 12, color: C.ink, fontFamily: "Inter, sans-serif" }, itemStyle: { color: C.ink }, cursor: { fill: "rgba(23,61,50,0.05)" } };

const Kpi = ({ label, value, sub, warn }) => (
  <div className={card + " px-5 py-4"}>
    <div className="text-xs font-medium text-muted">{label}</div>
    <div className={`font-display text-3xl font-extrabold ${warn ? "text-danger" : "text-forest"}`}>{value}</div>
    <div className="text-sm text-muted">{sub}</div>
  </div>
);

export default function Analytics({ projects, tasks }) {
  const [sel, setSel] = useState(null);
  if (!tasks.length) return <Empty>No tasks to analyse yet. Add some tasks first.</Empty>;
  const done = tasks.filter((t) => t.status === "Completed").length;
  const late = tasks.filter(overdue).length;
  const byStatus = TASK_STATUS.map((name) => ({ name, value: tasks.filter((t) => t.status === name).length }));
  const byPriority = PRIORITY.map((name) => ({ name, tasks: tasks.filter((t) => t.priority === name).length }));
  const top = byPriority.reduce((a, b) => (b.tasks > a.tasks ? b : a)).name;
  const active = byPriority.find((p) => p.name === (sel ?? top)); // gold highlight: clicked bar, else the busiest priority

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-5">
        <Kpi label="Completion rate" value={Math.round((done / tasks.length) * 100) + "%"} sub={`${done} of ${tasks.length} tasks`} />
        <Kpi label="Overdue tasks" value={late} sub="past due, not completed" warn={late > 0} />
        <Kpi label="Projects" value={projects.length} sub={`${projects.filter((p) => p.status === "Active").length} active`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className={card + " p-5"}>
          <h2 className="mb-1 text-base font-bold text-forest">Tasks by status</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} stroke="#fff" strokeWidth={2}>{byStatus.map((s) => <Cell key={s.name} fill={STATUS_COLOR[s.name]} />)}</Pie>
                <Tooltip {...tooltip} />
                <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} formatter={(v) => <span style={{ color: C.ink }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
        <section className={card + " p-5"}>
          <h2 className="mb-1 text-base font-bold text-forest">Tasks by priority</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={byPriority} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid stroke={C.line} vertical={false} />
                <XAxis dataKey="name" tick={text} tickLine={false} axisLine={{ stroke: C.line }} />
                <YAxis allowDecimals={false} tick={text} tickLine={false} axisLine={false} />
                <Tooltip {...tooltip} />
                <RBar dataKey="tasks" radius={[4, 4, 0, 0]} maxBarSize={48} style={{ cursor: "pointer" }} onClick={(d) => setSel(d.name)}>
                  {byPriority.map((p) => <Cell key={p.name} fill={p.name === active.name ? C.gold : C.royal} />)}
                </RBar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-muted">Highlighted: <span className="font-medium text-ink">{active.name}</span> · {active.tasks} task{active.tasks === 1 ? "" : "s"} (click a bar to change)</p>
        </section>
      </div>
      <section className={card + " p-5"}>
        <h2 className="mb-3 text-base font-bold text-forest">Project progress</h2>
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
      </section>
    </div>
  );
}
