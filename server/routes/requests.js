const router = require("express").Router();
const JoinRequest = require("../models/JoinRequest");
const Team = require("../models/Team");
const User = require("../models/User");
const { protect } = require("../middleware/auth");
const { joinProblem, afterJoin } = require("../utils/membership");
const { withRatings } = require("../utils/ratings");

// POST /api/requests  { teamId, role, message }   (user asks to join a team)
router.post("/", protect, async (req, res) => {
  const { teamId, role, message } = req.body;
  const team = await Team.findById(teamId);
  if (!team) return res.status(404).json({ message: "Team not found" });
  const problem = await joinProblem(team, req.user._id);
  if (problem) return res.status(400).json({ message: problem });
  if (await JoinRequest.findOne({ team: teamId, user: req.user._id, status: "pending" }))
    return res.status(400).json({ message: "You already have a pending request or invitation for this team" });

  const request = await JoinRequest.create({ team: teamId, user: req.user._id, role, message });
  res.status(201).json(request);
});

// POST /api/requests/invite  { userId, teamId, role, message }   (team leader invites a user)
router.post("/invite", protect, async (req, res) => {
  const { userId, teamId, role, message } = req.body;
  const team = await Team.findById(teamId);
  if (!team) return res.status(404).json({ message: "Team not found" });
  if (!team.leader.equals(req.user._id)) return res.status(403).json({ message: "Only the team leader can invite teammates" });
  const target = await User.findById(userId);
  if (!target || target.blocked || target.role !== "user") return res.status(404).json({ message: "User not found" });
  const problem = await joinProblem(team, target._id);
  if (problem) return res.status(400).json({ message: target.name + ": " + problem.charAt(0).toLowerCase() + problem.slice(1) });
  if (await JoinRequest.findOne({ team: teamId, user: userId, status: "pending" }))
    return res.status(400).json({ message: target.name + " already has a pending request or invitation for this team" });

  const invite = await JoinRequest.create({
    team: teamId, user: userId, invitedBy: req.user._id, type: "invite",
    role: role || target.roles?.[0], message,
  });
  res.status(201).json(invite);
});

// GET /api/requests/mine  (join requests I sent)
router.get("/mine", protect, async (req, res) => {
  const list = await JoinRequest.find({ user: req.user._id, type: { $ne: "invite" } }).populate("team", "name").sort({ createdAt: -1 });
  res.json(list);
});

// GET /api/requests/received  (join requests for teams I lead)
router.get("/received", protect, async (req, res) => {
  const myTeams = await Team.find({ leader: req.user._id }).select("_id");
  const list = await JoinRequest.find({ team: { $in: myTeams.map((t) => t._id) }, type: { $ne: "invite" } })
    .populate("team", "name")
    .populate("user", "name college skills")
    .sort({ createdAt: -1 });
  res.json(await withRatings(list.filter((r) => r.user), (r) => r.user));
});

// GET /api/requests/invites  (invitations sent TO me)
router.get("/invites", protect, async (req, res) => {
  const list = await JoinRequest.find({ user: req.user._id, type: "invite" })
    .populate("team", "name")
    .populate("invitedBy", "name")
    .sort({ createdAt: -1 });
  res.json(await withRatings(list, (r) => r.invitedBy));
});

// GET /api/requests/invites-sent  (invitations I sent as a leader)
router.get("/invites-sent", protect, async (req, res) => {
  const list = await JoinRequest.find({ invitedBy: req.user._id, type: "invite" })
    .populate("team", "name")
    .populate("user", "name")
    .sort({ createdAt: -1 });
  res.json(list);
});

// PUT /api/requests/:id/cancel  (the sender of a join request only)
router.put("/:id/cancel", protect, async (req, res) => {
  const request = await JoinRequest.findById(req.params.id);
  if (!request || request.type === "invite") return res.status(404).json({ message: "Request not found" });
  if (!request.user.equals(req.user._id)) return res.status(403).json({ message: "Not your request" });
  if (request.status !== "pending") return res.status(400).json({ message: "Only pending requests can be cancelled" });
  request.status = "cancelled";
  await request.save();
  res.json(request);
});

// PUT /api/requests/:id/cancel-invite  (the leader who sent the invitation)
router.put("/:id/cancel-invite", protect, async (req, res) => {
  const invite = await JoinRequest.findById(req.params.id);
  if (!invite || invite.type !== "invite") return res.status(404).json({ message: "Invitation not found" });
  if (!invite.invitedBy || !invite.invitedBy.equals(req.user._id)) return res.status(403).json({ message: "Not your invitation" });
  if (invite.status !== "pending") return res.status(400).json({ message: "Only pending invitations can be cancelled" });
  invite.status = "cancelled";
  await invite.save();
  res.json(invite);
});

// Add the person to the team and tidy up their other pending requests
async function join(team, request, role) {
  team.members.push({ user: request.user, role });
  await team.save();
  request.status = "accepted";
  await request.save();
  await afterJoin(team, request.user);
}

// PUT /api/requests/:id/accept  and  /reject   (team leader only, for join requests)
async function decide(req, res, action) {
  const request = await JoinRequest.findById(req.params.id);
  if (!request || request.type === "invite") return res.status(404).json({ message: "Request not found" });
  const team = await Team.findById(request.team);
  if (!team) return res.status(404).json({ message: "This team no longer exists" });
  if (!team.leader.equals(req.user._id)) return res.status(403).json({ message: "Only the team leader can do this" });
  if (request.status !== "pending") return res.status(400).json({ message: "Request is already " + request.status });

  if (action === "accept") {
    const problem = await joinProblem(team, request.user);
    if (problem) return res.status(400).json({ message: problem });
    await join(team, request, request.role);
  } else {
    request.status = "rejected";
    await request.save();
  }
  res.json(request);
}
router.put("/:id/accept", protect, (req, res) => decide(req, res, "accept"));
router.put("/:id/reject", protect, (req, res) => decide(req, res, "reject"));

// PUT /api/requests/:id/accept-invite  and  /decline-invite   (the invited user only)
async function decideInvite(req, res, action) {
  const invite = await JoinRequest.findById(req.params.id);
  if (!invite || invite.type !== "invite") return res.status(404).json({ message: "Invitation not found" });
  if (!invite.user.equals(req.user._id)) return res.status(403).json({ message: "This invitation is not for you" });
  if (invite.status !== "pending") return res.status(400).json({ message: "Invitation is already " + invite.status });

  if (action === "accept") {
    const team = await Team.findById(invite.team);
    if (!team) return res.status(404).json({ message: "This team no longer exists" });
    const problem = await joinProblem(team, req.user._id);
    if (problem) return res.status(400).json({ message: problem });
    await join(team, invite, invite.role || req.user.roles?.[0] || "Full Stack Developer");
  } else {
    invite.status = "rejected";
    await invite.save();
  }
  res.json(invite);
}
router.put("/:id/accept-invite", protect, (req, res) => decideInvite(req, res, "accept"));
router.put("/:id/decline-invite", protect, (req, res) => decideInvite(req, res, "decline"));

module.exports = router;
