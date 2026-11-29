const mongoose = require("mongoose");

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. "Shirt", "Bridal Lehenga"
    price: { type: Number, required: true, min: 0 },    // starting price in ₹
    days: { type: Number, default: 7, min: 1 },          // typical turnaround
  },
  { _id: false }
);

const tailorSchema = new mongoose.Schema(
  {
    // ── Personal ──
    emailid: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    contact: { type: String, default: "", trim: true },
    dob: { type: String, default: "" },
    gender: { type: String, default: "" },
    address: { type: String, default: "" },
    city: { type: String, default: "", trim: true },

    // ── Professional ──
    category: { type: String, default: "" },  // Men / Women / Kids / Unisex
    specialty: { type: String, default: "" }, // headline speciality
    since: { type: String, default: "" },     // year started
    worktype: { type: String, default: "" },  // Boutique / Shop / Home studio / Freelance
    shopAddress: { type: String, default: "" },
    shopCity: { type: String, default: "", trim: true },
    bio: { type: String, default: "" },
    languages: { type: [String], default: [] },
    services: { type: [serviceSchema], default: [] },
    startingPrice: { type: Number, default: 0 },
    homeVisit: { type: Boolean, default: false },
    social: { type: String, default: "" },
    otherInfo: { type: String, default: "" },

    // ── Media ──
    profilepic: { type: String, default: "" },
    portfolio: { type: [String], default: [] },

    // ── Trust & KYC ──
    aadharMasked: { type: String, default: "" }, // XXXX-XXXX-1234 — full number is never stored
    aadharcard: { type: String, default: "" },   // document URL, visible to admin only
    kycStatus: { type: String, enum: ["None", "Pending", "Verified", "Rejected"], default: "None" },
    verified: { type: Boolean, default: false },

    // ── Aggregates (denormalised for fast search) ──
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    ordersCompleted: { type: Number, default: 0 },
    acceptingOrders: { type: Boolean, default: true },
    blocked: { type: Boolean, default: false }, // mirrors the owner's account block — hidden from search
  },
  { timestamps: true }
);

tailorSchema.pre("save", function (next) {
  if (this.services && this.services.length) {
    this.startingPrice = Math.min(...this.services.map((s) => s.price));
  }
  next();
});

// Public projection — hides KYC document & contact details until a booking exists.
tailorSchema.methods.toPublic = function () {
  const o = this.toObject();
  delete o.aadharcard;
  delete o.aadharMasked;
  delete o.dob;
  delete o.address;
  delete o.__v;
  return o;
};

module.exports = mongoose.model("tailors", tailorSchema);
