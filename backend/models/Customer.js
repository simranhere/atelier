const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    emailid: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, default: "" },
    phone: { type: String, default: "" },
    address: { type: String, default: "" },
    city: { type: String, default: "", trim: true },
    state: { type: String, default: "" },
    gender: { type: String, enum: ["Male", "Female", "Other", ""], default: "" },
    profilepic: { type: String, default: "" },
    savedTailors: [{ type: mongoose.Schema.Types.ObjectId, ref: "tailors" }],
  },
  { versionKey: false, timestamps: true }
);

module.exports = mongoose.model("customers", customerSchema);
