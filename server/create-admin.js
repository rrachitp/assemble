// npm run create-admin                      -> uses ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME from .env
// npm run create-admin -- email password "Name"
// Creates the admin account, or makes an existing account an admin.
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

async function run() {
  const [email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD, name = process.env.ADMIN_NAME || "Admin"] = process.argv.slice(2);
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env, or run: npm run create-admin -- email password \"Name\"");
  if (password.length < 8) throw new Error("Use an admin password of at least 8 characters");

  await mongoose.connect(process.env.MONGO_URI);
  const hashed = await bcrypt.hash(password, 10);
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    existing.role = "admin";
    existing.blocked = false;
    existing.password = hashed;
    await existing.save();
    console.log(`${existing.email} is now an admin (password updated).`);
  } else {
    await User.create({ name, email, password: hashed, role: "admin" });
    console.log(`Admin account created: ${email}`);
  }
  process.exit();
}
run().catch((e) => { console.error(e.message); process.exit(1); });
