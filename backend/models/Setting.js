const mongoose = require("mongoose");

// Single document (key "platform") holding admin-configurable platform settings.
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: "platform" },
    platformFeePercent: { type: Number, default: 8, min: 0, max: 30 },
    allowCustomerSignups: { type: Boolean, default: true },
    allowTailorSignups: { type: Boolean, default: true },
    requireKycForBookings: { type: Boolean, default: false },
    announcement: { type: String, default: "", maxlength: 200 },
    supportEmail: { type: String, default: "hello@theatelier.in" },
  },
  { versionKey: false, timestamps: true }
);

settingSchema.statics.get = async function () {
  let doc = await this.findOne({ key: "platform" });
  if (!doc) doc = await this.create({ key: "platform", platformFeePercent: Number(process.env.PLATFORM_FEE_PERCENT || 8) });
  return doc;
};

module.exports = mongoose.model("settings", settingSchema);
