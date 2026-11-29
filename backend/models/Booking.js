const mongoose = require("mongoose");
const { BOOKING_FLOW } = require("../utils/constants");

const STATUSES = [...BOOKING_FLOW, "Declined", "Cancelled"];

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES },
    at: { type: Date, default: Date.now },
    by: { type: String, default: "" }, // Customer / Tailor / System
    note: { type: String, default: "" },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    code: { type: String, unique: true },
    customerEmail: { type: String, required: true, lowercase: true, index: true },
    customerName: { type: String, default: "" },
    customerPhone: { type: String, default: "" },
    tailor: { type: mongoose.Schema.Types.ObjectId, ref: "tailors", required: true, index: true },
    tailorEmail: { type: String, required: true, lowercase: true, index: true },
    tailorName: { type: String, default: "" },

    service: { type: String, required: true },       // e.g. "Sherwani"
    estimatedPrice: { type: Number, default: 0 },    // from tailor's price list
    quote: { type: Number, default: 0 },             // confirmed by tailor
    fabric: { type: String, enum: ["Own fabric", "Tailor sources fabric"], default: "Own fabric" },
    fitting: { type: String, enum: ["Visit studio", "Home visit"], default: "Visit studio" },
    measurements: { type: Map, of: String, default: {} },
    measurementLabel: { type: String, default: "" },
    notes: { type: String, default: "" },
    preferredDate: { type: Date },
    dueDate: { type: Date },

    status: { type: String, enum: STATUSES, default: "Requested", index: true },
    history: { type: [historySchema], default: [] },
    reviewed: { type: Boolean, default: false },
  },
  { versionKey: false, timestamps: true }
);

bookingSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model("bookings", bookingSchema);
