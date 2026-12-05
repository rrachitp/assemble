// Match score out of 100: skills 40 + role 20 + domains 20 + experience 10 + availability 10.
// Without a team it compares two people. With a team it scores how well the person fills
// that team's gaps: its missing skills and its missing positions.
const levels = ["Beginner", "Intermediate", "Advanced"];
const lower = (arr) => (arr || []).map((s) => s.toLowerCase());

module.exports = function calcMatch(me, other, team) {
  let score = 0;
  const reasons = [];
  const otherSkills = lower(other.skills);

  // 1. Skills (40)
  if (team) {
    const needed = team.readiness.missingSkills;
    const covers = needed.filter((s) => otherSkills.includes(s.toLowerCase()));
    if (covers.length > 0) {
      score += (covers.length / needed.length) * 40;
      reasons.push("Has skills your team needs: " + covers.join(", "));
    }
  } else {
    const mine = lower(me.skills);
    const common = other.skills.filter((s) => mine.includes(s.toLowerCase()));
    if (common.length > 0) {
      score += Math.min(common.length / Math.max(mine.length, 1), 1) * 40;
      reasons.push("Shared skills: " + common.join(", "));
    }
  }

  // 2. Role (20)
  if (team) {
    const fills = other.roles.filter((r) => team.readiness.missingRoles.includes(r));
    if (fills.length > 0) {
      score += 20;
      reasons.push("Can fill an open position: " + fills.join(", "));
    }
  } else {
    const newRoles = other.roles.filter((r) => !me.roles.includes(r));
    if (newRoles.length > 0) {
      score += 20;
      reasons.push("Brings a different role: " + newRoles.join(", "));
    }
  }

  // 3. Domains (20)
  const commonDomains = other.domains.filter((d) => me.domains.includes(d));
  if (commonDomains.length > 0) {
    score += Math.min(commonDomains.length / Math.max(me.domains.length, 1), 1) * 20;
    reasons.push("Same domains: " + commonDomains.join(", "));
  }

  // 4. Experience (10 same level, 5 one level apart)
  const diff = Math.abs(levels.indexOf(me.experience) - levels.indexOf(other.experience));
  if (diff === 0) {
    score += 10;
    reasons.push("Same experience level");
  } else if (diff === 1) {
    score += 5;
    reasons.push("Similar experience level");
  }

  // 5. Availability (10)
  if (other.available) {
    score += 10;
    reasons.push("Available for a team");
  }

  return { percent: Math.round(score), reasons };
};
