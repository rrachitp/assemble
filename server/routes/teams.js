const router = require("express").Router();
const Team = require("../models/Team");
const Hackathon = require("../models/Hackathon");
const JoinRequest = require("../models/JoinRequest");
const { protect, adminOnly } = require("../middleware/auth");
const { populateTeam, withStats } = require("../utils/teamStats");
const { registrationOpen, getStatus } = require("../utils/hackathonStatus");
const { escapeRegex } = require("../utils/validate");

// Team size must fit the hackathon's own limits
const sizeProblem = (size, h) =>
  size > h.maxTeam ? `${h.name} allows at most ${h.maxTeam} people per team`
  : size < h.minTeam ? `${h.name} needs at least ${h.minTeam} people per team` : null;

// Once a hackathon is over the team is kept as it was, so teammates can review each other
const isEnded = async (team) => {
  const h = await Hackathon.findById(team.hackathon);
  return !!h && getStatus(h) === "completed";
};
const LOCKED = "This hackathon has ended, so the team can no longer be changed";

// GET /api/teams?q=&hackathon=&role=&skill=&status=   (status: open | full | active | past)
router.get("/", protect, async (req, res) => {
  const { q, hackathon, role, skill, status } = req.query;
  const filter = { isPublic: true };
  if (q) filter.name = new RegExp(escapeRegex(q), "i");
  if (hackathon) filter.hackathon = hackathon;
  if (role) filter.positions = role;
  if (skill) filter.requiredSkills = new RegExp("^" + escapeRegex(skill.trim()) + "$", "i");

  let teams = (await populateTeam(Team.find(filter).sort({ createdAt: -1 }))).map(withStats);
  const s = (status || "").toLowerCase();
  if (s === "past") teams = teams.filter((t) => t.ended);
  else if (s === "active") teams = teams.filter((t) => !t.ended);
  else if (s) teams = teams.filter((t) => !t.ended && t.status.toLowerCase() === s);
  res.json(teams);
});

// GET /api/teams/mine  (teams I lead or belong to)
router.get("/mine", protect, async (req, res) => {
  const teams = await populateTeam(Team.find({ "members.user": req.user._id }));
  res.json(teams.map(withStats));
});

// Admin: all teams including private ones
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  res.json((await populateTeam(Team.find().sort({ createdAt: -1 }))).map(withStats));
});

router.get("/:id", protect, async (req, res) => {
  const team = await populateTeam(Team.findById(req.params.id));
  if (!team) return res.status(404).json({ message: "Team not found" });
  res.json(withStats(team));
});

// POST /api/teams  (creator becomes the leader and first member)
router.post("/", protect, async (req, res) => {
  const { name, description, hackathon, maxSize, positions, requiredSkills, isPublic, myRole } = req.body;
  if (!name || !hackathon) return res.status(400).json({ message: "Team name and hackathon are required" });

  const h = await Hackathon.findById(hackathon);
  if (!h) return res.status(404).json({ message: "Hackathon not found" });
  if (!registrationOpen(h)) return res.status(400).json({ message: "Registration for this hackathon has closed" });
  const size = Number(maxSize) || 4;
  const problem = sizeProblem(size, h);
  if (problem) return res.status(400).json({ message: problem });
  const existing = await Team.findOne({ hackathon, "members.user": req.user._id });
  if (existing) return res.status(400).json({ message: `You are already in ${existing.name} for this hackathon` });

  const team = await Team.create({
    name, description, hackathon, maxSize: size,
    positions: positions || [],
    requiredSkills: requiredSkills || [],
    isPublic: isPublic !== false,
    leader: req.user._id,
    members: [{ user: req.user._id, role: myRole || "Full Stack Developer" }],
  });
  res.status(201).json(team);
});

// PUT /api/teams/:id  (leader only)
router.put("/:id", protect, async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) return res.status(404).json({ message: "Team not found" });
  if (!team.leader.equals(req.user._id)) return res.status(403).json({ message: "Only the leader can edit" });
  if (await isEnded(team)) return res.status(400).json({ message: LOCKED });

  ["name", "description", "maxSize", "positions", "requiredSkills", "isPublic"].forEach((f) => {
    if (req.body[f] !== undefined) team[f] = req.body[f];
  });
  const h = await Hackathon.findById(team.hackathon);
  const problem = h && sizeProblem(team.maxSize, h);
  if (problem) return res.status(400).json({ message: problem });
  await team.save();
  res.json(team);
});

// DELETE /api/teams/:id  (leader or admin)
router.delete("/:id", protect, async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) return res.status(404).json({ message: "Team not found" });
  if (!team.leader.equals(req.user._id) && req.user.role !== "admin")
    return res.status(403).json({ message: "Not allowed" });
  if (req.user.role !== "admin" && (await isEnded(team))) return res.status(400).json({ message: LOCKED });
  await JoinRequest.deleteMany({ team: team._id });
  await team.deleteOne();
  res.json({ message: "Team deleted" });
});

// DELETE /api/teams/:id/leave  (a member leaves; if the leader leaves, the next member becomes leader)
router.delete("/:id/leave", protect, async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) return res.status(404).json({ message: "Team not found" });
  if (!team.members.some((m) => m.user.equals(req.user._id))) return res.status(400).json({ message: "You are not in this team" });
  if (await isEnded(team)) return res.status(400).json({ message: LOCKED });

  team.members = team.members.filter((m) => !m.user.equals(req.user._id));
  if (team.members.length === 0) {
    await JoinRequest.deleteMany({ team: team._id });
    await team.deleteOne();
    return res.json({ message: "You left and the team was deleted because it was empty" });
  }
  if (team.leader.equals(req.user._id)) {
    team.leader = team.members[0].user;
    // invitations sent by the old leader are no longer valid
    await JoinRequest.updateMany({ team: team._id, type: "invite", status: "pending" }, { status: "cancelled" });
  }
  await team.save();
  res.json({ message: "You left the team" });
});

// DELETE /api/teams/:id/members/:userId  (leader removes a member)
router.delete("/:id/members/:userId", protect, async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) return res.status(404).json({ message: "Team not found" });
  if (!team.leader.equals(req.user._id)) return res.status(403).json({ message: "Only the leader can remove members" });
  if (team.leader.equals(req.params.userId)) return res.status(400).json({ message: "Leader cannot be removed" });
  if (await isEnded(team)) return res.status(400).json({ message: LOCKED });
  team.members = team.members.filter((m) => !m.user.equals(req.params.userId));
  await team.save();
  res.json({ message: "Member removed" });
});

module.exports = router;
