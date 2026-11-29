const mongoose = require("mongoose");

// Saved measurement profiles ("My kurta", "Dad — suit") reused across bookings.
const measurementSchema = new mongoose.Schema(
  {
    customerEmail: { type: String, required: true, lowercase: true, index: true },
    label: { type: String, required: true, trim: true },
    unit: { type: String, enum: ["in", "cm"], default: "in" },
    values: { type: Map, of: String, default: {} },
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model("measurements", measurementSchema);
