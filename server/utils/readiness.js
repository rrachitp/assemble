// Team readiness: counts how many required positions are filled by real members.
// team must have members.user populated (to read skills).
module.exports = function calcReadiness(team) {
  const used = [];
  const missingRoles = [];
  let filled = 0;

  for (const position of team.positions) {
    const i = team.members.findIndex((m, idx) => !used.includes(idx) && m.role === position);
    if (i >= 0) {
      used.push(i);
      filled++;
    } else {
      missingRoles.push(position);
    }
  }

  const memberSkills = [];
  team.members.forEach((m) => (m.user?.skills || []).forEach((s) => memberSkills.push(s.toLowerCase())));
  const missingSkills = team.requiredSkills.filter((s) => !memberSkills.includes(s.toLowerCase()));

  const total = team.positions.length;
  const percent = total === 0 ? 0 : Math.round((filled / total) * 100);

  let status = "Not Ready";
  if (percent === 100 && missingSkills.length === 0) status = "Ready";
  else if (percent >= 50) status = "Almost Ready";

  return { total, filled, remaining: total - filled, percent, missingRoles, missingSkills, status };
};
