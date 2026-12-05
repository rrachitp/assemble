const calcReadiness = require("./readiness");
const { getStatus } = require("./hackathonStatus");

exports.populateTeam = (query) =>
  query
    .populate("hackathon", "name domain deadline startDate endDate minTeam maxTeam")
    .populate("leader", "name")
    .populate("members.user", "name college skills roles github linkedin");

// Adds memberCount, status (Open/Full) and readiness to a team
exports.withStats = (team) => {
  const t = team.toObject();
  t.members = t.members.filter((m) => m.user); // skip accounts that no longer exist
  t.memberCount = t.members.length;
  t.status = t.members.length >= t.maxSize ? "Full" : "Open";
  t.readiness = calcReadiness(t);
  t.ended = !!t.hackathon && getStatus(t.hackathon) === "completed"; // team is locked once its hackathon is over
  return t;
};
