const express = require("express");
const { asyncHandler: h } = require("../middleware/errors");
const { requireAuth, requireRole, optionalAuth } = require("../middleware/auth");

const auth = require("../controllers/authController");
const customer = require("../controllers/customerController");
const tailor = require("../controllers/tailorController");
const booking = require("../controllers/bookingController");
const review = require("../controllers/reviewController");
const admin = require("../controllers/adminController");
const pub = require("../controllers/publicController");

const r = express.Router();
const C = [requireAuth, requireRole("Customer")];
const T = [requireAuth, requireRole("Tailor")];
const A = [requireAuth, requireRole("Admin")];

// ── Auth ──
r.post("/user/signup", h(auth.signup));
r.post("/user/login", h(auth.login));
r.get("/user/me", requireAuth, h(auth.me));

// ── Public discovery ──
r.get("/public/stats", h(pub.stats));
r.get("/public/featured", h(pub.featured));
r.get("/public/settings", h(pub.settings));
r.get("/tailors", h(tailor.search));
r.get("/tailors/cities", h(tailor.cities));
r.get("/tailors/specialties", h(tailor.specialties));
r.get("/tailors/:id", optionalAuth, h(tailor.getPublicProfile));
r.get("/tailors/:tailorId/reviews", h(review.listForTailor));

// ── Customer ──
r.get("/customer/me", ...C, h(customer.getProfile));
r.put("/customer/me", ...C, h(customer.updateProfile));
r.get("/customer/saved", ...C, h(customer.getSaved));
r.post("/customer/saved/:tailorId", ...C, h(customer.toggleSaved));
r.get("/customer/measurements", ...C, h(customer.listMeasurements));
r.post("/customer/measurements", ...C, h(customer.saveMeasurement));
r.put("/customer/measurements/:id", ...C, h(customer.saveMeasurement));
r.delete("/customer/measurements/:id", ...C, h(customer.deleteMeasurement));
r.get("/customer/reviews", ...C, h(review.mine));
r.post("/reviews", ...C, h(review.upsert));

// ── Tailor studio ──
r.get("/tailor/me", ...T, h(tailor.getMyProfile));
r.put("/tailor/me", ...T, h(tailor.updateMyProfile));
r.post("/tailor/extract-aadhaar", ...T, h(tailor.extractAadhaar));
r.get("/tailor/reviews", ...T, h(tailor.myReviews));
r.post("/tailor/reviews/:id/reply", ...T, h(tailor.replyToReview));

// ── Bookings (both roles) ──
r.post("/bookings", ...C, h(booking.create));
r.get("/bookings", requireAuth, requireRole("Customer", "Tailor"), h(booking.listMine));
r.get("/bookings/summary", requireAuth, requireRole("Customer", "Tailor"), h(booking.summary));
r.get("/bookings/:id", requireAuth, h(booking.getOne));
r.patch("/bookings/:id/status", requireAuth, requireRole("Customer", "Tailor"), h(booking.updateStatus));
r.post("/bookings/:id/notes", requireAuth, requireRole("Customer", "Tailor"), h(booking.addNote));

// ── Admin console ──
r.get("/admin/stats", ...A, h(admin.stats));
r.get("/admin/users", ...A, h(admin.listUsers));
r.patch("/admin/users/:id/status", ...A, h(admin.setUserStatus));
r.patch("/admin/users/:id/toggle", ...A, h(admin.toggleUser));
r.post("/admin/admins", ...A, h(admin.createAdmin));
r.get("/admin/tailors", ...A, h(admin.listTailors));
r.patch("/admin/tailors/:id/kyc", ...A, h(admin.setKyc));
r.get("/admin/bookings", ...A, h(admin.listBookings));
r.patch("/admin/bookings/:id/cancel", ...A, h(admin.forceCancel));
r.get("/admin/reviews", ...A, h(admin.listReviews));
r.delete("/admin/reviews/:id", ...A, h(admin.deleteReview));
r.get("/admin/settings", ...A, h(admin.getSettings));
r.put("/admin/settings", ...A, h(admin.updateSettings));
r.get("/admin/logs", ...A, h(admin.listLogs));

module.exports = r;
