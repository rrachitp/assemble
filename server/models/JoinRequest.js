const mongoose = require("mongoose");

const requestSchema = new mongoose.Schema(
  {
    team: { type: mongoose.Schema.Types.ObjectId, ref: "Team", required: true },
    // "join": user asks to join a team | "invite": team leader invites the user
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["join", "invite"], default: "join" },
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    role: String,
    message: { type: String, trim: true, maxlength: [300, "Message must be under 300 characters"] },
    status: { type: String, enum: ["pending", "accepted", "rejected", "cancelled"], default: "pending" },
  },
  { timestamps: true }
);

requestSchema.index({ user: 1, status: 1 });
requestSchema.index({ team: 1, status: 1 });

module.exports = mongoose.model("JoinRequest", requestSchema);
