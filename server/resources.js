import { Router } from "express";
import mongoose from "mongoose";
import { Project, Task } from "./models.js";
import { requireAuth } from "./auth.js";

const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => obj?.[k] !== undefined).map((k) => [k, obj[k]]));
const bad = (res, code, error) => res.status(code).json({ error });
const isId = (v) => typeof v === "string" && mongoose.isValidObjectId(v) && String(new mongoose.Types.ObjectId(v)) === v;

// Builds a CRUD router for a user-owned model. `fields` is the whitelist (userId is never client-settable).
// `check(req, data)` may return an error string. `filters` are the query params allowed on list.
function crud(Model, name, { fields, filters = [], check, onDelete }) {
  const r = Router();
  r.use(requireAuth);
  r.param("id", (req, res, next, id) => (isId(id) ? next() : bad(res, 400, "Invalid id")));
  const find = (req) => Model.findOne({ _id: req.params.id, userId: req.user._id });

  r.get("/", async (req, res) => {
    const q = { userId: req.user._id };
    for (const f of filters) {
      if (req.query[f] === undefined) continue;
      if (typeof req.query[f] !== "string") return bad(res, 400, `Invalid ${f}`);
      if (f === "projectId" && !isId(req.query[f])) return bad(res, 400, "Invalid projectId");
      q[f] = req.query[f];
    }
    res.json({ data: await Model.find(q).sort({ createdAt: -1 }) });
  });

  r.post("/", async (req, res) => {
    const data = pick(req.body, fields);
    const err = await check?.(req, data);
    if (err) return bad(res, err.code, err.msg);
    res.status(201).json({ data: await Model.create({ ...data, userId: req.user._id }) });
  });

  r.get("/:id", async (req, res) => {
    const doc = await find(req);
    doc ? res.json({ data: doc }) : bad(res, 404, `${name} not found`);
  });

  r.put("/:id", async (req, res) => {
    const doc = await find(req);
    if (!doc) return bad(res, 404, `${name} not found`);
    const data = pick(req.body, fields);
    const err = await check?.(req, data);
    if (err) return bad(res, err.code, err.msg);
    doc.set(data);
    res.json({ data: await doc.save() });
  });

  r.delete("/:id", async (req, res) => {
    const doc = await find(req);
    if (!doc) return bad(res, 404, `${name} not found`);
    await onDelete?.(doc);
    await doc.deleteOne();
    res.json({ data: { id: doc._id } });
  });

  return r;
}

export const projects = crud(Project, "Project", {
  fields: ["title", "description", "status", "deadline"],
  filters: ["status"],
  onDelete: (p) => Task.deleteMany({ projectId: p._id, userId: p.userId }), // no orphaned tasks
});

export const tasks = crud(Task, "Task", {
  fields: ["projectId", "title", "description", "status", "priority", "dueDate"],
  filters: ["projectId", "status", "priority"],
  async check(req, data) {
    // 404 (not 403) for a project that isn't yours, so ids of other users' projects aren't confirmed
    if (data.projectId === undefined && req.method === "PUT") return;
    if (!isId(data.projectId)) return { code: 400, msg: "A valid projectId is required" };
    if (!(await Project.exists({ _id: data.projectId, userId: req.user._id }))) return { code: 404, msg: "Project not found" };
  },
});
