const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    emailid: { type: String, required: true, unique: true, lowercase: true, trim: true },
    pwd: { type: String, required: true }, // bcrypt hash
    utype: { type: String, required: true, enum: ["Admin", "Customer", "Tailor"] },
    name: { type: String, trim: true, default: "" },
    dos: { type: Date, default: Date.now },
    status: { type: Boolean, default: true }, // false = blocked by an admin
    blockedReason: { type: String, default: "" },
    blockedAt: { type: Date },
    blockedBy: { type: String, default: "" },
    lastLogin: { type: Date },
  },
  { versionKey: false, timestamps: true }
);

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.pwd;
    return ret;
  },
});

module.exports = mongoose.model("users", userSchema);
