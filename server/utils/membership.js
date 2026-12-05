// Shared rules for joining a team, used by join requests, invitations and team creation.
const Team = require("../models/Team");
const Hackathon = require("../models/Hackathon");
const JoinRequest = require("../models/JoinRequest");
const { registrationOpen } = require("./hackathonStatus");

// Returns an error message, or null if the user may join
exports.joinProblem = async (team, userId) => {
  if (team.members.some((m) => m.user.equals(userId))) return "Already a member of this team";
  if (team.members.length >= team.maxSize) return "This team is full";
  const hackathon = await Hackathon.findById(team.hackathon);
  if (!hackathon) return "This hackathon no longer exists";
  if (!registrationOpen(hackathon)) return "Registration for this hackathon has closed";
  const other = await Team.findOne({ hackathon: team.hackathon, "members.user": userId, _id: { $ne: team._id } });
  if (other) return "Already in another team (" + other.name + ") for this hackathon";
  return null;
};

// After someone joins: close their other pending requests/invites for this hackathon,
// and if the team is now full, decline everything still pending for it.
exports.afterJoin = async (team, userId) => {
  const sameHackathon = await Team.find({ hackathon: team.hackathon }).select("_id");
  await JoinRequest.updateMany(
    { user: userId, status: "pending", team: { $in: sameHackathon.map((t) => t._id) } },
    { status: "cancelled" }
  );
  if (team.members.length >= team.maxSize) {
    await JoinRequest.updateMany({ team: team._id, status: "pending" }, { status: "rejected" });
  }
};
