const router = require("express").Router();
const User = require("../models/User");
const Team = require("../models/Team");
const { protect, adminOnly } = require("../middleware/auth");
const calcMatch = require("../utils/match");
const { populateTeam, withStats } = require("../utils/teamStats");
const { escapeRegex } = require("../utils/validate");
const { withRatings } = require("../utils/ratings");

// GET /api/users?q=&skill=&role=&college=&experience=&available=&domain=&team=
// Other users with a match percentage, best match first.
// With ?team=<id> (a team you belong to) the score is based on what that team still needs.
router.get("/", protect, async (req, res) => {
  const { q, skill, role, college, experience, available, domain, team: teamId } = req.query;
  const filter = { _id: { $ne: req.user._id }, role: "user", blocked: false };
  if (q) filter.name = new RegExp(escapeRegex(q), "i");
  if (skill) filter.skills = new RegExp("^" + escapeRegex(skill.trim()) + "$", "i");
  if (role) filter.roles = role;
  if (college) filter.college = new RegExp(escapeRegex(college), "i");
  if (experience) filter.experience = experience;
  if (available === "true") filter.available = true;
  if (domain) filter.domains = domain;

  let team = null;
  let busy = new Set();
  if (teamId) {
    const found = await populateTeam(Team.findById(teamId));
    if (!found || !found.members.some((m) => m.user?._id.equals(req.user._id)))
      return res.status(404).json({ message: "Team not found" });
    team = withStats(found);
    filter._id = { $nin: [req.user._id, ...team.members.map((m) => m.user._id)] };
    // people already in another team for the same hackathon cannot be invited
    if (team.hackathon) {
      const others = await Team.find({ hackathon: team.hackathon._id, _id: { $ne: team._id } }).select("members.user");
      others.forEach((t) => t.members.forEach((m) => busy.add(String(m.user))));
    }
  }

  const users = await User.find(filter).select(User.PRIVATE);
  const result = users
    .map((u) => ({ ...u.toObject(), match: calcMatch(req.user, u, team), inOtherTeam: busy.has(String(u._id)) }))
    .sort((a, b) => b.match.percent - a.match.percent);
  res.json(await withRatings(result, (u) => u._id));
});

// GET /api/users/skills  (every skill in use, most common first, for suggestions)
router.get("/skills", protect, async (req, res) => {
  const counts = {};
  const display = {};
  (await User.find({ blocked: false }).select("skills")).forEach((u) =>
    u.skills.forEach((s) => {
      const key = s.toLowerCase();
      counts[key] = (counts[key] || 0) + 1;
      display[key] ||= s;
    })
  );
  res.json(Object.keys(counts).sort((a, b) => counts[b] - counts[a]).map((k) => display[k]));
});

// PUT /api/users/me  (update own profile)
router.put("/me", protect, async (req, res) => {
  const allowed = ["name", "college", "courseYear", "bio", "location", "skills", "roles",
    "experience", "domains", "github", "linkedin", "available", "gender", "dateOfBirth", "phone"];
  allowed.forEach((f) => {
    if (req.body[f] !== undefined) req.user[f] = req.body[f] === "" && f === "dateOfBirth" ? undefined : req.body[f];
  });
  await req.user.save();
  res.json(req.user);
});

// ---- Admin: manage users ----
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  const users = await User.find().select("-password").sort({ createdAt: -1 });
  res.json(await withRatings(users, (u) => u._id));
});

router.put("/admin/:id/block", protect, adminOnly, async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.role === "admin") return res.status(400).json({ message: "Admin accounts cannot be blocked" });
  user.blocked = !user.blocked;
  await user.save();
  res.json({ blocked: user.blocked });
});

// GET /api/users/:id  (public profile + their public teams + match with me)
router.get("/:id", protect, async (req, res) => {
  const user = await User.findById(req.params.id).select(User.PRIVATE);
  if (!user || user.role === "admin") return res.status(404).json({ message: "User not found" });
  const teams = await Team.find({ "members.user": user._id, isPublic: true }).populate("hackathon", "name").select("name hackathon members maxSize");
  const [rated] = await withRatings([user], (u) => u._id);
  res.json({
    ...rated,
    match: user._id.equals(req.user._id) ? null : calcMatch(req.user, user),
    teams: teams.map((t) => ({
      _id: t._id, name: t.name, hackathon: t.hackathon, memberCount: t.members.length, maxSize: t.maxSize,
      role: t.members.find((m) => m.user.equals(user._id))?.role,
    })),
  });
});

module.exports = router;
