import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import auth from "./auth.js";
import { projects, tasks } from "./resources.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  res.json({ status: "ok", db: states[mongoose.connection.readyState] });
});

app.use("/api/auth", auth);
app.use("/api/projects", projects);
app.use("/api/tasks", tasks);

app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") return res.status(400).json({ error: "Invalid JSON" });
  if (err.name === "ValidationError") return res.status(400).json({ error: Object.values(err.errors).map((e) => e.message).join("; ") });
  if (err.name === "CastError") return res.status(400).json({ error: `Invalid ${err.path}` });
  if (err.code === 11000) return res.status(409).json({ error: "Email already registered" });
  console.error(err.message);
  res.status(500).json({ error: "Internal server error" });
});

const { MONGODB_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error("MONGODB_URI and JWT_SECRET must be set in server/.env");
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI, { dbName: "lifeflow", serverSelectionTimeoutMS: 10000 });
  console.log(`MongoDB connected (db: ${mongoose.connection.name})`);
} catch (e) {
  // e.message can echo host details but not the password
  console.error("MongoDB connection failed:", e.message);
  process.exit(1);
}

app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`));
