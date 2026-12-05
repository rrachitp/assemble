const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const rateLimit = require("../middleware/rateLimit");

const loginLimit = rateLimit({ limit: 10, minutes: 15, message: "Too many login attempts. Try again in 15 minutes." });
const registerLimit = rateLimit({ limit: 10, minutes: 60, message: "Too many accounts created from this network. Try again later." });

const makeToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

// POST /api/auth/register
router.post("/register", registerLimit, async (req, res) => {
  const { name, email, password, college, courseYear } = req.body;
  if (!name?.trim() || !email || !password) return res.status(400).json({ message: "Name, email and password are required" });
  if (password.length < 6) return res.status(400).json({ message: "Password must be at least 6 characters" });
  if (await User.findOne({ email: String(email).toLowerCase().trim() })) return res.status(400).json({ message: "Email already registered" });

  const hashed = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, password: hashed, college, courseYear });
  const safe = user.toObject();
  delete safe.password;
  res.status(201).json({ token: makeToken(user._id), user: safe });
});

// POST /api/auth/login
router.post("/login", loginLimit, async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email || "").toLowerCase().trim() });
  if (!user || !(await bcrypt.compare(password || "", user.password)))
    return res.status(400).json({ message: "Invalid email or password" });
  if (user.blocked) return res.status(403).json({ message: "Your account is blocked" });
  const safe = user.toObject();
  delete safe.password;
  res.json({ token: makeToken(user._id), user: safe });
});

// GET /api/auth/me
router.get("/me", protect, (req, res) => res.json(req.user));

module.exports = router;
