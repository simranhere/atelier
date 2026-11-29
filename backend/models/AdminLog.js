const mongoose = require("mongoose");

// Audit trail of every admin action (block, verify, force-cancel, settings change…).
const adminLogSchema = new mongoose.Schema(
  {
    admin: { type: String, required: true },   // admin email
    action: { type: String, required: true },  // e.g. "user.block"
    target: { type: String, default: "" },     // email / order code / tailor name
    note: { type: String, default: "" },
  },
  { versionKey: false, timestamps: { createdAt: true, updatedAt: false } }
);

module.exports = mongoose.model("adminlogs", adminLogSchema);
