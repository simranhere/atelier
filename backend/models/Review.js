const mongoose = require("mongoose");

// Collection name differs from the v1 "reviews" collection (which had a unique index on mobile).
const reviewSchema = new mongoose.Schema(
  {
    tailor: { type: mongoose.Schema.Types.ObjectId, ref: "tailors", required: true, index: true },
    customerEmail: { type: String, required: true, lowercase: true },
    customerName: { type: String, default: "" },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "bookings" },
    service: { type: String, default: "" },
    star: { type: Number, required: true, min: 1, max: 5 },
    review: { type: String, required: true, trim: true, maxlength: 1000 },
    verifiedOrder: { type: Boolean, default: false },
    reply: { type: String, default: "" }, // tailor's public reply
  },
  { versionKey: false, timestamps: true }
);

reviewSchema.index({ tailor: 1, customerEmail: 1 }, { unique: true });

module.exports = mongoose.model("tailorreviews", reviewSchema);
