const Tailor = require("../models/Tailor");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const Setting = require("../models/Setting");

// Live traction numbers for the landing page.
async function stats(_req, res) {
  const [tailors, delivered, reviews, cities] = await Promise.all([
    Tailor.find({ name: { $ne: "" }, blocked: { $ne: true } }).select("rating verified"),
    Booking.countDocuments({ status: "Delivered" }),
    Review.countDocuments(),
    Tailor.distinct("city"),
  ]);
  const rated = tailors.filter((t) => t.rating > 0);
  res.json({
    status: true,
    tailors: tailors.length,
    verified: tailors.filter((t) => t.verified).length,
    cities: cities.filter(Boolean).length,
    delivered,
    reviews,
    avgRating: rated.length ? +(rated.reduce((s, t) => s + t.rating, 0) / rated.length).toFixed(1) : 0,
  });
}

async function featured(_req, res) {
  const docs = await Tailor.find({ verified: true, blocked: { $ne: true }, name: { $ne: "" } }).sort({ rating: -1, reviewCount: -1 }).limit(6);
  const reviews = await Review.find({ star: 5 }).sort({ createdAt: -1 }).limit(6);
  res.json({ status: true, docs: docs.map((d) => d.toPublic()), reviews });
}

// Public, non-sensitive settings the web app needs (announcement banner, sign-up switches).
async function settings(_req, res) {
  const s = await Setting.get();
  res.json({
    status: true,
    announcement: s.announcement, allowCustomerSignups: s.allowCustomerSignups,
    allowTailorSignups: s.allowTailorSignups, feePercent: s.platformFeePercent, supportEmail: s.supportEmail,
  });
}

module.exports = { stats, featured, settings };
