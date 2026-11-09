import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "./models.js";

const router = Router();
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, createdAt: u.createdAt });
const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const bad = (res, code, error) => res.status(code).json({ error });

export async function requireAuth(req, res, next) {
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null;
  if (!token) return bad(res, 401, "Authentication required");
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(id);
  } catch {
    return bad(res, 401, "Invalid or expired token");
  }
  if (!req.user) return bad(res, 401, "User no longer exists");
  next();
}

router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string" || !name.trim() || !email.trim() || !password)
    return bad(res, 400, "name, email and password are required");
  if (!/^\S+@\S+\.\S+$/.test(email)) return bad(res, 400, "Invalid email");
  if (password.length < 8) return bad(res, 400, "Password must be at least 8 characters");
  if (await User.exists({ email: email.trim().toLowerCase() })) return bad(res, 409, "Email already registered");
  // a concurrent duplicate is caught by the unique index -> 409 in the error handler
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ data: { token: sign(user), user: publicUser(user) } });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string") return bad(res, 400, "email and password are required");
  const user = await User.findOne({ email: email.trim().toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return bad(res, 401, "Invalid email or password");
  res.json({ data: { token: sign(user), user: publicUser(user) } });
});

router.get("/me", requireAuth, (req, res) => res.json({ data: publicUser(req.user) }));

export default router;
