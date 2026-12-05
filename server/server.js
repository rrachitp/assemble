require("dotenv").config();
const mongoose = require("mongoose");
const app = require("./app");

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) {
  console.error("Missing MONGO_URI or JWT_SECRET. Copy .env.example to .env in the server folder.");
  process.exit(1);
}
if (JWT_SECRET === "change_this_to_a_long_random_string" || JWT_SECRET.length < 16) {
  if (process.env.NODE_ENV === "production") {
    console.error("Refusing to start: set a long, random JWT_SECRET in production.");
    process.exit(1);
  }
  console.warn("Warning: JWT_SECRET is weak or the example value. Change it in server/.env before deploying.");
}

mongoose
  .connect(MONGO_URI)
  .then(() => app.listen(PORT, () => console.log("Server running on port " + PORT)))
  .catch((e) => {
    console.error("MongoDB connection failed:", e.message);
    console.error("Is the MongoDB service running? Check MONGO_URI in server/.env");
    process.exit(1);
  });
