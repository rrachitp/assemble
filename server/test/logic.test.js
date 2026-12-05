// Unit tests for the pure logic (no database needed)
const { test } = require("node:test");
const assert = require("node:assert");
const calcMatch = require("../utils/match");
const calcReadiness = require("../utils/readiness");
const { getStatus, registrationOpen } = require("../utils/hackathonStatus");
const { escapeRegex, cleanList, isUrl } = require("../utils/validate");

const day = 864e5;
const person = (o) => ({ skills: [], roles: [], domains: [], experience: "Beginner", available: false, ...o });

test("match: identical profile scores skills, domains, experience and availability but not role", () => {
  const me = person({ skills: ["Python"], roles: ["AI/ML Developer"], domains: ["AI/ML"], experience: "Advanced" });
  const other = person({ ...me, available: true });
  const m = calcMatch(me, other);
  assert.strictEqual(m.percent, 80);
  assert.ok(!m.reasons.some((r) => r.startsWith("Brings")));
});

test("match: skills compare case-insensitively", () => {
  const m = calcMatch(person({ skills: ["react"] }), person({ skills: ["React"] }));
  assert.ok(m.reasons.includes("Shared skills: React"));
});

test("match: with a team, role points go only to people who fill a missing position", () => {
  const team = { readiness: { missingRoles: ["AI/ML Developer"], missingSkills: ["Python", "Figma"] } };
  const me = person({ roles: ["Frontend Developer"] });
  const ml = calcMatch(me, person({ roles: ["AI/ML Developer"], skills: ["Python"] }), team);
  const be = calcMatch(me, person({ roles: ["Backend Developer"] }), team);
  assert.strictEqual(ml.percent, 20 + 20 + 10); // role + half the missing skills + same level
  assert.strictEqual(be.percent, 10);
});

test("readiness: fills positions once each and reports missing skills", () => {
  const team = {
    positions: ["Frontend Developer", "Backend Developer", "AI/ML Developer"],
    requiredSkills: ["React", "Python"],
    members: [
      { role: "Frontend Developer", user: { skills: ["react"] } },
      { role: "Frontend Developer", user: { skills: [] } },
    ],
  };
  const r = calcReadiness(team);
  assert.strictEqual(r.filled, 1);
  assert.strictEqual(r.percent, 33);
  assert.deepStrictEqual(r.missingSkills, ["Python"]);
  assert.strictEqual(r.status, "Not Ready");
});

test("readiness: Ready only when every position and skill is covered", () => {
  const r = calcReadiness({ positions: ["UI/UX Designer"], requiredSkills: ["Figma"], members: [{ role: "UI/UX Designer", user: { skills: ["Figma"] } }] });
  assert.strictEqual(r.status, "Ready");
});

test("hackathon status and registration window come from the dates", () => {
  const now = Date.now();
  assert.strictEqual(getStatus({ startDate: new Date(now + day), endDate: new Date(now + 2 * day) }), "upcoming");
  assert.strictEqual(getStatus({ startDate: new Date(now - day), endDate: new Date(now + day) }), "ongoing");
  assert.strictEqual(getStatus({ startDate: new Date(now - 3 * day), endDate: new Date(now - day) }), "completed");
  assert.strictEqual(registrationOpen({ deadline: new Date(now) }), true); // open until the end of the deadline day
  assert.strictEqual(registrationOpen({ deadline: new Date(now - 2 * day) }), false);
});

test("validation helpers", () => {
  assert.ok(new RegExp(escapeRegex("C++ (beta)*")).test("C++ (beta)*"));
  assert.deepStrictEqual(cleanList([" React", "react", "", "Node.js "]), ["React", "Node.js"]);
  assert.ok(isUrl("https://github.com/x"));
  assert.ok(!isUrl("github.com/x"));
});
