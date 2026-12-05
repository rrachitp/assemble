const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Checks the JWT and attaches the logged-in user to req.user
exports.protect = async (req, res, next) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return res.status(401).json({ message: "Please login first" });
  let id;
  try {
    ({ id } = jwt.verify(header.slice(7), process.env.JWT_SECRET));
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
  const user = await User.findById(id).select("-password");
  if (!user) return res.status(401).json({ message: "User not found" });
  if (user.blocked) return res.status(403).json({ message: "Your account is blocked" });
  req.user = user;
  next();
};

exports.adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ message: "Admin access only" });
  next();
};
