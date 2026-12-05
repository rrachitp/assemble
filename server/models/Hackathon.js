const mongoose = require("mongoose");
const { isUrl } = require("../utils/validate");

const hackathonSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 1000 },
    domain: String,
    mode: { type: String, enum: ["Online", "Offline"], default: "Online" },
    startDate: Date,
    endDate: Date,
    deadline: Date,
    minTeam: { type: Number, default: 1, min: [1, "Minimum team size is 1"] },
    maxTeam: { type: Number, default: 4, min: [1, "Maximum team size must be at least 1"] },
    prize: { type: String, trim: true, maxlength: 60 },
    link: { type: String, trim: true, validate: { validator: (v) => !v || isUrl(v), message: "Registration link must start with http:// or https://" } },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

// Rules that compare two fields
hackathonSchema.pre("validate", function (next) {
  if (this.startDate && this.endDate && this.endDate < this.startDate) this.invalidate("endDate", "End date must be after the start date");
  if (this.deadline && this.startDate && this.deadline > this.startDate) this.invalidate("deadline", "Registration deadline must be on or before the start date");
  if (this.maxTeam < this.minTeam) this.invalidate("maxTeam", "Maximum team size must be at least the minimum");
  next();
});

module.exports = mongoose.model("Hackathon", hackathonSchema);
