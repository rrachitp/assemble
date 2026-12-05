const router = require("express").Router();
const Hackathon = require("../models/Hackathon");
const Team = require("../models/Team");
const { protect } = require("../middleware/auth");
const { getStatus, registrationOpen } = require("../utils/hackathonStatus");
const { escapeRegex } = require("../utils/validate");

const withStatus = (h) => ({ ...h.toObject(), status: getStatus(h), registrationOpen: registrationOpen(h) });

// Fields a client may set; status and createdBy are always decided by the server
const pick = (body) => {
  const out = {};
  ["name", "description", "domain", "mode", "startDate", "endDate", "deadline", "minTeam", "maxTeam", "prize", "link"]
    .forEach((f) => { if (body[f] !== undefined) out[f] = body[f] === "" ? undefined : body[f]; });
  return out;
};

// GET /api/hackathons?q=&domain=&mode=&status=
router.get("/", async (req, res) => {
  const { q, domain, mode, status } = req.query;
  const filter = {};
  if (q) filter.name = new RegExp(escapeRegex(q), "i");
  if (domain) filter.domain = domain;
  if (mode) filter.mode = mode;

  let list = (await Hackathon.find(filter).sort({ deadline: 1 })).map(withStatus);
  if (status) list = list.filter((h) => h.status === status);
  res.json(list);
});

// GET /api/hackathons/recommended  (open hackathons, your domains first, then the closest deadline)
router.get("/recommended", protect, async (req, res) => {
  const open = (await Hackathon.find()).filter(registrationOpen).map(withStatus);
  const myTeams = await Team.find({ "members.user": req.user._id }).select("hackathon name");
  const list = open
    .map((h) => ({
      ...h,
      matchesDomain: req.user.domains.includes(h.domain),
      myTeam: myTeams.find((t) => t.hackathon.equals(h._id))?.name || null,
    }))
    .sort((a, b) => b.matchesDomain - a.matchesDomain || new Date(a.deadline || 8.64e15) - new Date(b.deadline || 8.64e15));
  res.json(list.slice(0, 4));
});

// GET /api/hackathons/:id  (includes how many teams are formed for it)
router.get("/:id", async (req, res) => {
  const h = await Hackathon.findById(req.params.id);
  if (!h) return res.status(404).json({ message: "Hackathon not found" });
  res.json({ ...withStatus(h), teamCount: await Team.countDocuments({ hackathon: h._id }) });
});

// Any logged-in user can add a hackathon
router.post("/", protect, async (req, res) => {
  res.status(201).json(await Hackathon.create({ ...pick(req.body), createdBy: req.user._id }));
});

// Edit / delete: admin or the user who added it
const canManage = (h, user) => user.role === "admin" || (h.createdBy && h.createdBy.equals(user._id));

router.put("/:id", protect, async (req, res) => {
  const h = await Hackathon.findById(req.params.id);
  if (!h) return res.status(404).json({ message: "Hackathon not found" });
  if (!canManage(h, req.user)) return res.status(403).json({ message: "Only the admin or the creator can edit this" });
  Object.assign(h, pick(req.body));
  await h.save();
  res.json(h);
});

router.delete("/:id", protect, async (req, res) => {
  const h = await Hackathon.findById(req.params.id);
  if (!h) return res.status(404).json({ message: "Hackathon not found" });
  if (!canManage(h, req.user)) return res.status(403).json({ message: "Only the admin or the creator can delete this" });
  const teams = await Team.countDocuments({ hackathon: h._id });
  if (teams > 0) return res.status(400).json({ message: `${teams} team(s) are registered for this hackathon. Remove them first.` });
  await h.deleteOne();
  res.json({ message: "Hackathon deleted" });
});

module.exports = router;
