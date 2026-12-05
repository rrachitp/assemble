const mongoose = require("mongoose");
const { isUrl, cleanList } = require("../utils/validate");

const age = (d) => (Date.now() - new Date(d)) / (365.25 * 864e5);
const optionalUrl = { validator: (v) => !v || isUrl(v), message: "Enter a full link starting with http:// or https://" };

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: [60, "Name is too long"] },
    email: {
      type: String, required: true, unique: true, lowercase: true, trim: true,
      match: [/^\S+@\S+\.\S+$/, "Enter a valid email"],
    },
    password: { type: String, required: true },
    college: { type: String, trim: true, maxlength: 100 },
    courseYear: { type: String, trim: true, maxlength: 40 },
    bio: { type: String, trim: true, maxlength: [500, "Bio must be under 500 characters"] },
    location: { type: String, trim: true, maxlength: 100 },
    skills: { type: [String], set: cleanList, validate: { validator: (v) => v.length <= 20, message: "Add at most 20 skills" } },
    roles: [String],
    experience: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
    domains: [String],
    github: { type: String, trim: true, validate: optionalUrl },
    linkedin: { type: String, trim: true, validate: optionalUrl },
    available: { type: Boolean, default: true },
    gender: { type: String, enum: { values: ["", "Female", "Male", "Non-binary", "Prefer not to say"], message: "Choose a gender from the list" }, default: "" },
    dateOfBirth: {
      type: Date,
      validate: { validator: (d) => !d || (age(d) >= 16 && age(d) <= 100), message: "Date of birth must give an age between 16 and 100" },
    },
    phone: { type: String, trim: true, validate: { validator: (v) => !v || /^[6-9]\d{9}$/.test(v), message: "Enter a 10-digit mobile number" } },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    blocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Fields other students never see (only the user and the admin)
userSchema.statics.PRIVATE = "-password -email -phone -dateOfBirth";

module.exports = mongoose.model("User", userSchema);
