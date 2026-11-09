import mongoose from "mongoose";

const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model, required: true });
const opts = { timestamps: true };

export const User = mongoose.model("User", new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
}, opts));

const projectSchema = new Schema({
  userId: ref("User"),
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "", trim: true },
  status: { type: String, enum: ["Planning", "Active", "Completed", "Archived"], default: "Planning" },
  deadline: Date,
}, opts);
projectSchema.index({ userId: 1, status: 1 });
export const Project = mongoose.model("Project", projectSchema);

const taskSchema = new Schema({
  userId: ref("User"),
  projectId: ref("Project"),
  title: { type: String, required: true, trim: true },
  description: { type: String, default: "", trim: true },
  status: { type: String, enum: ["Todo", "In Progress", "Completed"], default: "Todo" },
  priority: { type: String, enum: ["Low", "Medium", "High", "Urgent"], default: "Medium" },
  dueDate: Date,
}, opts);
taskSchema.index({ userId: 1, projectId: 1, status: 1 });
taskSchema.index({ userId: 1, priority: 1 });
export const Task = mongoose.model("Task", taskSchema);
