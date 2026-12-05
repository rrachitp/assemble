// Checks that the fictional demo data follows the same rules the API enforces (no database needed)
const { test } = require("node:test");
const assert = require("node:assert");
const { buildSeed, NAMES } = require("../demoData");
const { getStatus, registrationOpen } = require("../utils/hackathonStatus");

const d = buildSeed();
const teamByKey = Object.fromEntries(d.teams.map((t) => [t.key, t]));
const isMember = (t, u) => t.members.some((m) => m.user === u);

test("40 fictional demo students with unique example.com emails", () => {
  assert.strictEqual(d.students.length, 40);
  assert.strictEqual(NAMES.length, 40);
  assert.strictEqual(new Set(d.students.map((s) => s.email)).size, 40);
  assert.ok(d.students.every((s) => s.email.endsWith("@example.com")));
});

test("hackathon dates are in order", () => {
  Object.values(d.hackathons).forEach((h) => {
    assert.ok(h.deadline <= h.startDate && h.startDate <= h.endDate, h.name);
    assert.ok(h.minTeam <= h.maxTeam);
  });
});

test("teams respect sizes, positions and one team per hackathon", () => {
  const seen = new Set();
  d.teams.forEach((t) => {
    const h = d.hackathons[t.hk];
    assert.ok(t.maxSize >= Math.max(2, h.minTeam) && t.maxSize <= h.maxTeam, t.name + " size");
    assert.ok(t.members.length <= t.maxSize, t.name + " members");
    assert.ok(t.positions.length <= t.maxSize, t.name + " positions");
    assert.strictEqual(t.members[0].user, t.leader);
    t.members.forEach((m) => {
      const key = t.hk + ":" + m.user;
      assert.ok(!seen.has(key), "student in two teams for " + t.hk);
      seen.add(key);
      assert.ok(d.students[m.user].roles.includes(m.role), "member role is one of their roles");
    });
  });
  assert.strictEqual(d.teams.filter((t) => getStatus(d.hackathons[t.hk]) !== "completed").length, 10);
  assert.strictEqual(d.teams.filter((t) => getStatus(d.hackathons[t.hk]) === "completed").length, 5);
});

test("pending requests are valid: open registration, free student, free spot, role fits", () => {
  d.requests.filter((r) => r.status === "pending").forEach((r) => {
    const t = teamByKey[r.team];
    assert.ok(registrationOpen(d.hackathons[t.hk]));
    assert.ok(t.members.length < t.maxSize, "team has space");
    assert.ok(!d.teams.some((o) => o.hk === t.hk && isMember(o, r.user)), "not in a team for that hackathon");
    assert.ok(d.students[r.user].roles.includes(r.role), "role fits the student");
    assert.ok(!t.members.some((m) => m.role === r.role) || t.positions.filter((p) => p === r.role).length > 1, "role is still open");
    if (r.type === "invite") assert.strictEqual(r.invitedBy, t.leader);
  });
});

test("reviews only between teammates of finished hackathons, never self, never twice", () => {
  const keys = new Set();
  d.reviews.forEach((r) => {
    const t = teamByKey[r.team];
    assert.strictEqual(getStatus(d.hackathons[t.hk]), "completed");
    assert.ok(isMember(t, r.reviewer) && isMember(t, r.reviewee));
    assert.notStrictEqual(r.reviewer, r.reviewee);
    assert.ok(r.rating >= 1 && r.rating <= 5);
    const key = r.team + r.reviewer + ":" + r.reviewee;
    assert.ok(!keys.has(key));
    keys.add(key);
  });
});

test("demo accounts are set up for the walkthrough", () => {
  const { pastLeader, currentLeader, member, newcomer } = d.people;
  const leads = (u, past) => d.teams.some((t) => t.leader === u && (getStatus(d.hackathons[t.hk]) === "completed") === past);
  assert.ok(leads(pastLeader, true), "past leader leads a finished team");
  assert.strictEqual(d.reviews.filter((r) => r.reviewer === pastLeader).length, 0, "past leader still has ratings to give");
  assert.ok(leads(currentLeader, false), "current leader leads an active team");
  assert.ok(d.requests.some((r) => r.status === "pending" && r.type === "join" && teamByKey[r.team].leader === currentLeader));
  assert.ok(d.reviews.filter((r) => r.reviewee === member).length >= 2, "member has enough ratings to show an average");
  assert.ok(d.teams.some((t) => isMember(t, member) && t.leader !== member && getStatus(d.hackathons[t.hk]) !== "completed"));
  assert.ok(!d.teams.some((t) => isMember(t, newcomer)), "newcomer has no team");
  assert.ok(d.requests.some((r) => r.user === newcomer && r.type === "invite" && r.status === "pending"));
});
