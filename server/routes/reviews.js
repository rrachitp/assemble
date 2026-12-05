const router = require("express").Router();
const Review = require("../models/Review");
const Team = require("../models/Team");
const { protect, adminOnly } = require("../middleware/auth");
const { getStatus } = require("../utils/hackathonStatus");

const ended = (team) => team.hackathon && getStatus(team.hackathon) === "completed";

// GET /api/reviews/pending  (teammates I can still rate, grouped by team)
router.get("/pending", protect, async (req, res) => {
  const teams = await Team.find({ "members.user": req.user._id })
    .populate("hackathon", "name startDate endDate")
    .populate("members.user", "name roles");
  const done = await Review.find({ reviewer: req.user._id }).select("team reviewee");
  const doneKey = new Set(done.map((r) => r.team + ":" + r.reviewee));

  const list = teams.filter(ended).map((t) => ({
    team: { _id: t._id, name: t.name },
    hackathon: { _id: t.hackathon._id, name: t.hackathon.name, endDate: t.hackathon.endDate },
    teammates: t.members
      .filter((m) => m.user && !m.user._id.equals(req.user._id) && !doneKey.has(t._id + ":" + m.user._id))
      .map((m) => ({ _id: m.user._id, name: m.user.name, role: m.role })),
  })).filter((g) => g.teammates.length > 0);
  res.json(list);
});

// POST /api/reviews  { teamId, revieweeId, rating, comment }
router.post("/", protect, async (req, res) => {
  const { teamId, revieweeId, rating, comment } = req.body;
  const team = await Team.findById(teamId).populate("hackathon", "startDate endDate");
  if (!team) return res.status(404).json({ message: "Team not found" });
  if (!ended(team)) return res.status(400).json({ message: "You can rate teammates once the hackathon has ended" });
  const isMember = (id) => team.members.some((m) => m.user.equals(id));
  if (!isMember(req.user._id) || !isMember(revieweeId)) return res.status(403).json({ message: "You can only rate people who were in your team" });
  if (req.user._id.equals(revieweeId)) return res.status(400).json({ message: "You cannot rate yourself" });

  const review = await Review.create({
    team: team._id, hackathon: team.hackathon._id, reviewer: req.user._id, reviewee: revieweeId,
    rating: Number(rating), comment,
  });
  res.status(201).json(review);
});

// GET /api/reviews/user/:id  (visible reviews about a user; reviewers stay anonymous)
router.get("/user/:id", protect, async (req, res) => {
  const list = await Review.find({ reviewee: req.params.id, hidden: false })
    .populate("hackathon", "name").populate("team", "name").sort({ createdAt: -1 });
  res.json(list.map((r) => ({ _id: r._id, rating: r.rating, comment: r.comment, createdAt: r.createdAt, hackathon: r.hackathon?.name, team: r.team?.name })));
});

// ---- Admin: moderate reviews ----
router.get("/admin/all", protect, adminOnly, async (req, res) => {
  res.json(await Review.find()
    .populate("reviewer", "name").populate("reviewee", "name")
    .populate("team", "name").populate("hackathon", "name")
    .sort({ createdAt: -1 }));
});

router.put("/admin/:id/hide", protect, adminOnly, async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: "Review not found" });
  review.hidden = !review.hidden;
  await review.save();
  res.json({ hidden: review.hidden });
});

module.exports = router;
