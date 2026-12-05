// Small in-memory rate limiter (no extra package): max `limit` requests per IP within `minutes`.
// Good enough for one server; use a shared store such as Redis if you run several instances.
module.exports = function rateLimit({ limit, minutes, message }) {
  const hits = new Map();
  const windowMs = minutes * 60 * 1000;
  return (req, res, next) => {
    if (process.env.NODE_ENV === "test") return next();
    const now = Date.now();
    const key = req.ip;
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      res.set("Retry-After", Math.ceil((windowMs - (now - recent[0])) / 1000));
      return res.status(429).json({ message: message || "Too many attempts. Please try again later." });
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
};
