const mongoose = require("mongoose");
const { cleanList } = require("../utils/validate");

const teamSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Team name is required"], trim: true, maxlength: 60 },
    description: { type: String, trim: true, maxlength: 500 },
    hackathon: { type: mongoose.Schema.Types.ObjectId, ref: "Hackathon", required: true },
    leader: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // members include the leader; role = the position the member fills
    members: [{ user: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, role: String }],
    maxSize: { type: Number, default: 4, min: [2, "Team size must be at least 2"], max: [10, "Team size can be at most 10"] },
    positions: [String],
    requiredSkills: { type: [String], set: cleanList },
    isPublic: { type: Boolean, default: true },
  },
  { timestamps: true }
);

teamSchema.pre("validate", function (next) {
  if (this.positions.length > this.maxSize) this.invalidate("positions", "You chose more positions than the team size");
  if (this.members.length > this.maxSize) this.invalidate("maxSize", "Team size cannot be less than current members");
  next();
});

teamSchema.index({ hackathon: 1 });
teamSchema.index({ "members.user": 1 });

module.exports = mongoose.model("Team", teamSchema);
