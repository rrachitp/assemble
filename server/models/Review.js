const mongoose = require("mongoose");

// A rating one teammate gives another after their hackathon has ended
const reviewSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
    hackathon: { type: mongoose.Schema.Types.ObjectId, ref: "Hackathon", required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reviewee: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: { type: Number, required: [true, "Choose a rating"], min: [1, "Rating must be 1 to 5"], max: [5, "Rating must be 1 to 5"], validate: { validator: Number.isInteger, message: "Rating must be a whole number" } },
    comment: { type: String, trim: true, maxlength: [300, "Review must be under 300 characters"] },
    hidden: { type: Boolean, default: false },
  },
  { timestamps: true }
);

reviewSchema.index({ team: 1, reviewer: 1, reviewee: 1 }, { unique: true });
reviewSchema.index({ reviewee: 1, hidden: 1 });

module.exports = mongoose.model("Review", reviewSchema);
