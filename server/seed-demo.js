// npm run seed:demo  -> REPLACES all data with fictional demo data (for trying the app locally, never in production)
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const Hackathon = require("./models/Hackathon");
const Team = require("./models/Team");
const JoinRequest = require("./models/JoinRequest");
const Review = require("./models/Review");
const { buildSeed } = require("./demoData");

const DEMO_PASSWORD = "demo1234";

async function run() {
  if (process.env.NODE_ENV === "production") throw new Error("seed:demo is disabled when NODE_ENV=production");
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Hackathon, Team, JoinRequest, Review].map((M) => M.deleteMany()));
  const data = buildSeed();
  const password = await bcrypt.hash(DEMO_PASSWORD, 10);

  await User.create({ name: "Demo Admin", email: "admin@example.com", password, role: "admin" });
  const users = await User.insertMany(data.students.map((s) => ({ ...s, password })));

  const hackathons = {};
  for (const [key, h] of Object.entries(data.hackathons)) hackathons[key] = await Hackathon.create(h);

  const teams = {};
  for (const t of data.teams) {
    teams[t.key] = await Team.create({
      name: t.name, description: t.description, hackathon: hackathons[t.hk]._id, leader: users[t.leader]._id,
      maxSize: t.maxSize, positions: t.positions, requiredSkills: t.requiredSkills, isPublic: t.isPublic,
      members: t.members.map((m) => ({ user: users[m.user]._id, role: m.role })),
    });
  }

  await JoinRequest.insertMany(data.requests.map((r) => ({
    team: teams[r.team]._id, user: users[r.user]._id, type: r.type, role: r.role, message: r.message, status: r.status,
    invitedBy: r.invitedBy !== undefined ? users[r.invitedBy]._id : undefined,
  })));

  await Review.insertMany(data.reviews.map((r) => ({
    team: teams[r.team]._id, hackathon: hackathons[r.hk]._id, reviewer: users[r.reviewer]._id, reviewee: users[r.reviewee]._id,
    rating: r.rating, comment: r.comment,
  })));

  console.log(`Demo data loaded: ${users.length} fictional students, ${data.teams.length} teams, ${data.reviews.length} reviews.`);
  console.log(`All demo accounts use the password "${DEMO_PASSWORD}":`);
  [...data.demo, { label: "Admin", email: "admin@example.com" }].forEach((d) => console.log(`  ${d.label.padEnd(36)} ${d.email}`));
  console.log("Set VITE_DEMO_LOGINS=true in client/.env to show these as buttons on the login page.");
  process.exit();
}
run().catch((e) => { console.error(e.message); process.exit(1); });
