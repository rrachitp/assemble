const mongoose = require("mongoose");
const Review = require("../models/Review");
const Team = require("../models/Team");
const { getStatus } = require("./hackathonStatus");

// Average rating, number of ratings and hackathons completed, for many users at once.
// Uses a MongoDB aggregation pipeline: filter visible reviews -> group by reviewee -> average.
async function ratingSummary(userIds) {
  const ids = userIds.map(String);
  const objectIds = ids.map((id) => new mongoose.Types.ObjectId(id));
  const rows = await Review.aggregate([
    { $match: { reviewee: { $in: objectIds }, hidden: false } },
    { $group: { _id: "$reviewee", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const teams = await Team.find({ "members.user": { $in: objectIds } }).select("members.user hackathon").populate("hackathon", "startDate endDate");
  const out = {};
  ids.forEach((id) => (out[id] = { avg: null, count: 0, completed: 0 }));
  rows.forEach((r) => (out[String(r._id)] = { ...out[String(r._id)], avg: Math.round(r.avg * 10) / 10, count: r.count }));
  teams.forEach((t) => {
    if (!t.hackathon || getStatus(t.hackathon) !== "completed") return;
    t.members.forEach((m) => { if (out[String(m.user)]) out[String(m.user)].completed++; });
  });
  return out;
}

// Adds a "rating" object to each item; pick(item) returns the user (or user id) to rate
async function withRatings(items, pick) {
  const users = items.map(pick).filter(Boolean);
  const summary = await ratingSummary(users.map((u) => u._id || u));
  return items.map((item) => {
    const u = pick(item);
    const obj = item.toObject ? item.toObject() : item;
    return { ...obj, rating: u ? summary[String(u._id || u)] : null };
  });
}

module.exports = { ratingSummary, withRatings };
