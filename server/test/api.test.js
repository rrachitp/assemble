// API tests against a separate database (assemble_test), so demo data is never touched.
// Needs MongoDB running; tests are skipped if it is not.
require("dotenv").config();
process.env.NODE_ENV = "test";
process.env.MONGO_URI = process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/assemble_test";
process.env.JWT_SECRET ||= "test-secret";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const app = require("../app");
const Hackathon = require("../models/Hackathon");
const User = require("../models/User");
const JoinRequest = require("../models/JoinRequest");
const Team = require("../models/Team");

const day = 864e5;
let server, base, db = false;

async function api(method, path, body, token) {
  const res = await fetch(base + "/api" + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}
const register = async (name, extra = {}) => {
  const email = name.toLowerCase() + "@t.com";
  const { data } = await api("POST", "/auth/register", { name, email, password: "secret1" });
  if (Object.keys(extra).length) await api("PUT", "/users/me", extra, data.token);
  return { token: data.token, id: data.user._id };
};
const run = (name, fn) => it(name, async (t) => (db ? fn() : t.skip("MongoDB is not running")));

before(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 2000 });
    await mongoose.connection.dropDatabase();
    db = true;
  } catch {
    return;
  }
  server = app.listen(0);
  base = "http://127.0.0.1:" + server.address().port;
});

after(async () => {
  if (db) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server?.close();
});

describe("Assemble API", () => {
  const s = {};

  run("setup: users, admin and hackathons", async () => {
    s.lead = await register("Lead", { roles: ["Frontend Developer"], skills: ["React"] });
    s.ml = await register("Ml", { roles: ["AI/ML Developer"], skills: ["Python"] });
    s.be = await register("Be", { roles: ["Backend Developer"] });
    s.other = await register("Other");
    await User.create({ name: "Admin", email: "admin@t.com", password: await bcrypt.hash("admin123", 10), role: "admin" });
    s.admin = (await api("POST", "/auth/login", { email: "admin@t.com", password: "admin123" })).data.token;
    const now = Date.now();
    s.open = await Hackathon.create({ name: "Open Hack", domain: "AI/ML", startDate: new Date(now + 20 * day), endDate: new Date(now + 21 * day), deadline: new Date(now + 10 * day), minTeam: 2, maxTeam: 3 });
    s.closed = await Hackathon.create({ name: "Closed Hack", startDate: new Date(now + 5 * day), endDate: new Date(now + 6 * day), deadline: new Date(now - day) });
  });

  run("register rejects a bad email and a short password", async () => {
    assert.strictEqual((await api("POST", "/auth/register", { name: "X", email: "nope", password: "secret1" })).status, 400);
    assert.strictEqual((await api("POST", "/auth/register", { name: "X", email: "x@t.com", password: "123" })).status, 400);
  });

  run("register rejects a duplicate email", async () => {
    const r = await api("POST", "/auth/register", { name: "Again", email: "LEAD@t.com", password: "secret1" });
    assert.strictEqual(r.status, 400);
    assert.match(r.data.message, /already registered/);
  });

  run("login with a wrong password fails", async () => {
    assert.strictEqual((await api("POST", "/auth/login", { email: "lead@t.com", password: "wrong" })).status, 400);
  });

  run("protected routes need a token, admin routes need admin", async () => {
    assert.strictEqual((await api("GET", "/teams")).status, 401);
    assert.strictEqual((await api("GET", "/users/admin/all", null, s.lead.token)).status, 403);
    assert.strictEqual((await api("GET", "/users/admin/all", null, s.admin)).status, 200);
  });

  run("search text with regex symbols does not crash", async () => {
    assert.strictEqual((await api("GET", "/hackathons?q=" + encodeURIComponent("C++ (x"))).status, 200);
  });

  run("malformed ids return 400, unknown ids 404", async () => {
    assert.strictEqual((await api("GET", "/teams/abc", null, s.lead.token)).status, 400);
    assert.strictEqual((await api("GET", "/teams/" + new mongoose.Types.ObjectId(), null, s.lead.token)).status, 404);
  });

  run("profile rejects links that are not URLs", async () => {
    const r = await api("PUT", "/users/me", { github: "github.com/me" }, s.lead.token);
    assert.strictEqual(r.status, 400);
  });

  run("hackathon with end date before start date is rejected", async () => {
    const r = await api("POST", "/hackathons", { name: "Bad", startDate: "2027-03-10", endDate: "2027-03-01" }, s.lead.token);
    assert.strictEqual(r.status, 400);
    assert.match(r.data.message, /End date/);
  });

  run("team size must fit the hackathon limits", async () => {
    const r = await api("POST", "/teams", { name: "Big", hackathon: s.open._id, maxSize: 6 }, s.lead.token);
    assert.strictEqual(r.status, 400);
  });

  run("cannot create a team after registration closed", async () => {
    const r = await api("POST", "/teams", { name: "Late", hackathon: s.closed._id, maxSize: 2 }, s.lead.token);
    assert.match(r.data.message, /closed/);
  });

  run("create team: creator becomes leader and readiness is calculated", async () => {
    const r = await api("POST", "/teams", {
      name: "Alpha", hackathon: s.open._id, maxSize: 2, myRole: "Frontend Developer",
      positions: ["Frontend Developer", "AI/ML Developer"], requiredSkills: ["React", "Python"],
    }, s.lead.token);
    assert.strictEqual(r.status, 201);
    s.team = r.data._id;
    const t = (await api("GET", "/teams/" + s.team, null, s.lead.token)).data;
    assert.strictEqual(t.readiness.percent, 50);
    assert.deepStrictEqual(t.readiness.missingRoles, ["AI/ML Developer"]);
  });

  run("a second team for the same hackathon is refused", async () => {
    const r = await api("POST", "/teams", { name: "Beta", hackathon: s.open._id, maxSize: 2 }, s.lead.token);
    assert.match(r.data.message, /already in Alpha/);
  });

  run("team-aware matching ranks the person who fills the gap first", async () => {
    const list = (await api("GET", "/users?team=" + s.team, null, s.lead.token)).data;
    assert.strictEqual(list[0]._id, s.ml.id);
    assert.ok(list[0].match.reasons.some((x) => x.startsWith("Can fill an open position")));
  });

  run("join request, duplicate refused, then accepted by the leader", async () => {
    const r1 = await api("POST", "/requests", { teamId: s.team, role: "AI/ML Developer" }, s.ml.token);
    assert.strictEqual(r1.status, 201);
    assert.strictEqual((await api("POST", "/requests", { teamId: s.team }, s.ml.token)).status, 400);
    await api("POST", "/requests", { teamId: s.team, role: "Backend Developer" }, s.be.token);
    const acc = await api("PUT", `/requests/${r1.data._id}/accept`, null, s.lead.token);
    assert.strictEqual(acc.status, 200);
    const t = (await api("GET", "/teams/" + s.team, null, s.lead.token)).data;
    assert.strictEqual(t.memberCount, 2);
    assert.strictEqual(t.readiness.status, "Ready");
  });

  run("when the team becomes full, other pending requests are declined", async () => {
    const pending = await JoinRequest.findOne({ team: s.team, user: s.be.id });
    assert.strictEqual(pending.status, "rejected");
    const r = await api("POST", "/requests", { teamId: s.team }, s.other.token);
    assert.match(r.data.message, /full/);
  });

  run("a member can leave; when the leader leaves, the next member leads", async () => {
    assert.strictEqual((await api("DELETE", `/teams/${s.team}/leave`, null, s.lead.token)).status, 200);
    const t = (await api("GET", "/teams/" + s.team, null, s.ml.token)).data;
    assert.strictEqual(t.leader._id, s.ml.id);
    assert.strictEqual(t.memberCount, 1);
  });

  run("a hackathon with teams cannot be deleted", async () => {
    const r = await api("DELETE", "/hackathons/" + s.open._id, null, s.admin);
    assert.strictEqual(r.status, 400);
  });

  run("phone and date of birth are validated and private", async () => {
    assert.strictEqual((await api("PUT", "/users/me", { phone: "12345" }, s.ml.token)).status, 400);
    const ok = await api("PUT", "/users/me", { phone: "9876543210", dateOfBirth: "2003-05-04", gender: "Female" }, s.ml.token);
    assert.strictEqual(ok.status, 200);
    const seen = (await api("GET", "/users/" + s.ml.id, null, s.be.token)).data;
    assert.strictEqual(seen.gender, "Female");
    assert.strictEqual(seen.phone, undefined);
    assert.strictEqual(seen.dateOfBirth, undefined);
    assert.strictEqual(seen.email, undefined);
  });

  run("reviews: only after the hackathon ends, only teammates, once each", async () => {
    const now = Date.now();
    const past = await Hackathon.create({ name: "Past Hack", startDate: new Date(now - 10 * day), endDate: new Date(now - 8 * day), deadline: new Date(now - 12 * day) });
    const t = await Team.create({ name: "Old Team", hackathon: past._id, leader: s.be.id, maxSize: 3,
      members: [{ user: s.be.id, role: "Backend Developer" }, { user: s.ml.id, role: "AI/ML Developer" }] });
    s.pastTeam = String(t._id);

    const pending = (await api("GET", "/reviews/pending", null, s.be.token)).data;
    assert.strictEqual(pending[0].teammates[0]._id, s.ml.id);

    assert.strictEqual((await api("POST", "/reviews", { teamId: s.team, revieweeId: s.lead.id, rating: 5 }, s.ml.token)).status, 400); // hackathon still open
    assert.strictEqual((await api("POST", "/reviews", { teamId: s.pastTeam, revieweeId: s.lead.id, rating: 5 }, s.be.token)).status, 403); // not a teammate
    assert.strictEqual((await api("POST", "/reviews", { teamId: s.pastTeam, revieweeId: s.be.id, rating: 5 }, s.be.token)).status, 400); // self
    assert.strictEqual((await api("POST", "/reviews", { teamId: s.pastTeam, revieweeId: s.ml.id, rating: 7 }, s.be.token)).status, 400); // out of range
    const r = await api("POST", "/reviews", { teamId: s.pastTeam, revieweeId: s.ml.id, rating: 4, comment: "Solid work" }, s.be.token);
    assert.strictEqual(r.status, 201);
    s.review = r.data._id;
    const dup = await api("POST", "/reviews", { teamId: s.pastTeam, revieweeId: s.ml.id, rating: 5 }, s.be.token);
    assert.match(dup.data.message, /already rated/);
    assert.strictEqual((await api("GET", "/reviews/pending", null, s.be.token)).data.length, 0);
  });

  run("rating summary uses the aggregation and respects hidden reviews", async () => {
    let p = (await api("GET", "/users/" + s.ml.id, null, s.lead.token)).data;
    assert.deepStrictEqual([p.rating.avg, p.rating.count, p.rating.completed], [4, 1, 1]);
    assert.strictEqual((await api("PUT", `/reviews/admin/${s.review}/hide`, null, s.admin)).status, 200);
    p = (await api("GET", "/users/" + s.ml.id, null, s.lead.token)).data;
    assert.strictEqual(p.rating.count, 0);
    assert.strictEqual((await api("GET", "/reviews/user/" + s.ml.id, null, s.lead.token)).data.length, 0);
  });

  run("a team is locked once its hackathon has ended", async () => {
    const r = await api("DELETE", `/teams/${s.pastTeam}/leave`, null, s.ml.token);
    assert.match(r.data.message, /ended/);
    assert.strictEqual((await api("DELETE", `/teams/${s.pastTeam}`, null, s.be.token)).status, 400);
  });

  run("admin accounts cannot be blocked", async () => {
    const admin = await User.findOne({ role: "admin" });
    assert.strictEqual((await api("PUT", `/users/admin/${admin._id}/block`, null, s.admin)).status, 400);
  });

  run("a blocked user is locked out immediately, even with a valid token", async () => {
    await api("PUT", `/users/admin/${s.other.id}/block`, null, s.admin);
    assert.strictEqual((await api("GET", "/teams", null, s.other.token)).status, 403);
    assert.strictEqual((await api("POST", "/auth/login", { email: "other@t.com", password: "secret1" })).status, 403);
  });
});
