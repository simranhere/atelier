const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Tailor = require("../models/Tailor");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const AdminLog = require("../models/AdminLog");
const Setting = require("../models/Setting");
const { recomputeRating } = require("./reviewController");
const sendEmail = require("../utils/sendEmail");
const { HttpError } = require("../middleware/errors");
const { BOOKING_TERMINAL } = require("../utils/constants");

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const log = (req, action, target, note = "") =>
  AdminLog.create({ admin: req.user.emailid, action, target, note: String(note).slice(0, 300) }).catch(() => {});

// ───────────────────────── Overview ─────────────────────────

async function stats(_req, res) {
  const [users, tailors, bookings, reviewCount, settings, logs] = await Promise.all([
    User.find().select("utype dos createdAt status"),
    Tailor.find().select("city verified kycStatus rating"),
    Booking.find().select("status quote estimatedPrice updatedAt createdAt service"),
    Review.countDocuments(),
    Setting.get(),
    AdminLog.find().sort({ createdAt: -1 }).limit(8),
  ]);

  const fee = settings.platformFeePercent / 100;
  const delivered = bookings.filter((b) => b.status === "Delivered");
  const gmv = delivered.reduce((s, b) => s + (b.quote || b.estimatedPrice || 0), 0);

  const byStatus = {};
  bookings.forEach((b) => { byStatus[b.status] = (byStatus[b.status] || 0) + 1; });

  const cityMap = {};
  tailors.forEach((t) => { if (t.city) cityMap[t.city] = (cityMap[t.city] || 0) + 1; });

  const svcMap = {};
  bookings.forEach((b) => { svcMap[b.service] = (svcMap[b.service] || 0) + 1; });

  const now = Date.now();
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const start = now - (i + 1) * 7 * 864e5;
    const end = now - i * 7 * 864e5;
    const inWeek = users.filter((u) => { const t = new Date(u.dos || u.createdAt).getTime(); return t >= start && t < end; });
    weeks.push({
      week: new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      customers: inWeek.filter((u) => u.utype === "Customer").length,
      tailors: inWeek.filter((u) => u.utype === "Tailor").length,
    });
  }

  const ratedTailors = tailors.filter((t) => t.rating > 0);
  res.json({
    status: true,
    users: {
      total: users.length,
      customers: users.filter((u) => u.utype === "Customer").length,
      tailors: users.filter((u) => u.utype === "Tailor").length,
      admins: users.filter((u) => u.utype === "Admin").length,
      blocked: users.filter((u) => !u.status).length,
    },
    tailors: {
      total: tailors.length,
      verified: tailors.filter((t) => t.verified).length,
      pendingKyc: tailors.filter((t) => t.kycStatus === "Pending").length,
      avgRating: ratedTailors.length ? +(ratedTailors.reduce((s, t) => s + t.rating, 0) / ratedTailors.length).toFixed(2) : 0,
    },
    bookings: {
      total: bookings.length,
      active: bookings.filter((b) => !BOOKING_TERMINAL.includes(b.status)).length,
      delivered: delivered.length,
      byStatus,
      completionRate: bookings.length ? Math.round((delivered.length / bookings.length) * 100) : 0,
    },
    gmv,
    platformRevenue: Math.round(gmv * fee),
    feePercent: settings.platformFeePercent,
    reviews: reviewCount,
    topCities: Object.entries(cityMap).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([city, count]) => ({ city, count })),
    topServices: Object.entries(svcMap).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([service, count]) => ({ service, count })),
    weeks,
    recentActions: logs,
  });
}

// ───────────────────────── Users ─────────────────────────

async function listUsers(req, res) {
  const { utype, state, q } = req.query;
  const filter = {};
  if (utype) filter.utype = utype;
  if (state === "blocked") filter.status = false;
  if (state === "active") filter.status = true;
  if (q && q.trim()) {
    const rx = new RegExp(esc(q.trim()), "i");
    filter.$or = [{ emailid: rx }, { name: rx }];
  }
  const docs = await User.find(filter).sort({ dos: -1 }).limit(300);

  // Order counts per user, for context before blocking someone
  const emails = docs.map((u) => u.emailid);
  const bookings = emails.length
    ? await Booking.find({ $or: [{ customerEmail: { $in: emails } }, { tailorEmail: { $in: emails } }] }).select("customerEmail tailorEmail")
    : [];
  const counts = {};
  bookings.forEach((b) => {
    counts[b.customerEmail] = (counts[b.customerEmail] || 0) + 1;
    if (b.tailorEmail !== b.customerEmail) counts[b.tailorEmail] = (counts[b.tailorEmail] || 0) + 1;
  });

  res.json({ status: true, docs: docs.map((u) => ({ ...u.toJSON(), orders: counts[u.emailid] || 0 })) });
}

async function setUserStatus(req, res) {
  const u = await User.findById(req.params.id);
  if (!u) throw new HttpError(404, "User not found");
  if (u.utype === "Admin") throw new HttpError(400, "Admin accounts can't be blocked");

  const block = req.body.block === true || req.body.block === "true";
  const reason = String(req.body.reason || "").trim().slice(0, 200);
  if (block && !reason) throw new HttpError(400, "Give a reason for blocking — the user will see it");

  u.status = !block;
  u.blockedReason = block ? reason : "";
  u.blockedAt = block ? new Date() : undefined;
  u.blockedBy = block ? req.user.emailid : "";
  await u.save();

  if (u.utype === "Tailor") {
    await Tailor.updateOne({ emailid: u.emailid }, { $set: { blocked: block, ...(block ? { acceptingOrders: false } : {}) } });
  }
  // Cancel pending requests involving a blocked account so nobody is left waiting.
  let cancelled = 0;
  if (block) {
    const open = await Booking.find({
      $or: [{ customerEmail: u.emailid }, { tailorEmail: u.emailid }],
      status: { $in: ["Requested", "Confirmed"] },
    });
    for (const b of open) {
      b.status = "Cancelled";
      b.history.push({ status: "Cancelled", by: "System", note: "Cancelled by The Atelier support" });
      await b.save();
      cancelled++;
    }
  }

  log(req, block ? "user.block" : "user.unblock", u.emailid, block ? reason : "");
  if (block) sendEmail(u.emailid, "Your Atelier account has been blocked", "Account blocked", `Reason: ${reason}. Reply to this email if you think this is a mistake.`);

  res.json({
    status: true,
    msg: block ? `${u.name || u.emailid} is blocked${cancelled ? ` and ${cancelled} open order(s) were cancelled` : ""}` : `${u.name || u.emailid} is unblocked`,
    doc: u,
  });
}

async function createAdmin(req, res) {
  const emailid = String(req.body.emailid || "").trim().toLowerCase();
  const name = String(req.body.name || "").trim();
  const pwd = String(req.body.pwd || "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(emailid)) throw new HttpError(400, "Enter a valid email");
  if (pwd.length < 8) throw new HttpError(400, "Password must be at least 8 characters");
  if (await User.findOne({ emailid })) throw new HttpError(409, "An account with this email already exists");
  const doc = await User.create({ emailid, name, pwd: await bcrypt.hash(pwd, 10), utype: "Admin" });
  log(req, "admin.create", emailid);
  res.status(201).json({ status: true, msg: "Admin account created", doc });
}

// ───────────────────────── Tailors & KYC ─────────────────────────

async function listTailors(req, res) {
  const filter = {};
  if (req.query.kyc) filter.kycStatus = req.query.kyc;
  if (req.query.q && req.query.q.trim()) {
    const rx = new RegExp(esc(req.query.q.trim()), "i");
    filter.$or = [{ name: rx }, { emailid: rx }, { city: rx }];
  }
  const docs = await Tailor.find(filter).sort({ updatedAt: -1 }).limit(200);
  const users = await User.find({ emailid: { $in: docs.map((d) => d.emailid) } }).select("emailid _id status");
  const byEmail = Object.fromEntries(users.map((u) => [u.emailid, u]));
  res.json({
    status: true,
    docs: docs.map((d) => ({ ...d.toObject(), userId: byEmail[d.emailid]?._id, accountActive: byEmail[d.emailid]?.status ?? true })),
  });
}

async function setKyc(req, res) {
  const { decision, note = "" } = req.body; // Verified | Rejected
  if (!["Verified", "Rejected"].includes(decision)) throw new HttpError(400, "Decision must be Verified or Rejected");
  const doc = await Tailor.findByIdAndUpdate(
    req.params.id,
    { $set: { kycStatus: decision, verified: decision === "Verified" } },
    { new: true }
  );
  if (!doc) throw new HttpError(404, "Tailor not found");
  log(req, decision === "Verified" ? "kyc.verify" : "kyc.reject", doc.name, note);
  sendEmail(doc.emailid, `Verification ${decision.toLowerCase()}`, decision === "Verified" ? "You're verified" : "Verification needs another look",
    decision === "Verified" ? "Your studio now shows the verified badge and ranks higher in search." : `Please re-upload a clear Aadhaar image from your studio profile.${note ? ` Note: ${note}` : ""}`);
  res.json({ status: true, msg: `${doc.name} ${decision.toLowerCase()}`, doc });
}

// ───────────────────────── Orders ─────────────────────────

async function listBookings(req, res) {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.q && req.query.q.trim()) {
    const rx = new RegExp(esc(req.query.q.trim()), "i");
    filter.$or = [{ code: rx }, { customerName: rx }, { tailorName: rx }, { service: rx }];
  }
  const docs = await Booking.find(filter).sort({ updatedAt: -1 }).limit(200);
  res.json({ status: true, docs });
}

async function forceCancel(req, res) {
  const b = await Booking.findById(req.params.id);
  if (!b) throw new HttpError(404, "Order not found");
  if (BOOKING_TERMINAL.includes(b.status)) throw new HttpError(400, `This order is already ${b.status.toLowerCase()}`);
  const note = String(req.body.note || "").trim().slice(0, 300);
  if (!note) throw new HttpError(400, "Add a note — both parties will see it");
  b.status = "Cancelled";
  b.history.push({ status: "Cancelled", by: "System", note: `Cancelled by The Atelier support: ${note}` });
  await b.save();
  log(req, "order.cancel", b.code, note);
  [b.customerEmail, b.tailorEmail].forEach((to) =>
    sendEmail(to, `Order ${b.code} cancelled`, "Your order was cancelled by support", note));
  res.json({ status: true, msg: `Order ${b.code} cancelled`, doc: b });
}

// ───────────────────────── Reviews ─────────────────────────

async function listReviews(req, res) {
  const filter = {};
  if (req.query.maxStar) filter.star = { $lte: Number(req.query.maxStar) };
  const docs = await Review.find(filter).sort({ createdAt: -1 }).limit(200);
  const tailors = await Tailor.find({ _id: { $in: docs.map((r) => r.tailor) } }).select("name");
  const names = Object.fromEntries(tailors.map((t) => [String(t._id), t.name]));
  res.json({ status: true, docs: docs.map((r) => ({ ...r.toObject(), tailorName: names[String(r.tailor)] || "—" })) });
}

async function deleteReview(req, res) {
  const r = await Review.findById(req.params.id);
  if (!r) throw new HttpError(404, "Review not found");
  await Review.deleteOne({ _id: r._id });
  await Booking.updateMany({ tailor: r.tailor, customerEmail: r.customerEmail }, { $set: { reviewed: false } });
  await recomputeRating(r.tailor);
  log(req, "review.remove", r.customerName, String(req.body?.reason || r.review).slice(0, 120));
  res.json({ status: true, msg: "Review removed and rating recalculated" });
}

// ───────────────────────── Settings & audit log ─────────────────────────

async function getSettings(_req, res) {
  res.json({ status: true, doc: await Setting.get() });
}

async function updateSettings(req, res) {
  const doc = await Setting.get();
  const before = doc.toObject();
  const b = req.body;
  if (b.platformFeePercent !== undefined) {
    const v = Number(b.platformFeePercent);
    if (!(v >= 0 && v <= 30)) throw new HttpError(400, "Commission must be between 0% and 30%");
    doc.platformFeePercent = v;
  }
  ["allowCustomerSignups", "allowTailorSignups", "requireKycForBookings"].forEach((k) => {
    if (b[k] !== undefined) doc[k] = b[k] === true || b[k] === "true";
  });
  if (b.announcement !== undefined) doc.announcement = String(b.announcement).trim().slice(0, 200);
  if (b.supportEmail !== undefined) doc.supportEmail = String(b.supportEmail).trim().slice(0, 120);
  await doc.save();

  const changed = Object.keys(doc.toObject()).filter((k) => !["updatedAt", "createdAt", "_id"].includes(k) && String(doc[k]) !== String(before[k]));
  if (changed.length) log(req, "settings.update", changed.join(", "));
  res.json({ status: true, msg: "Settings saved", doc });
}

async function listLogs(_req, res) {
  const docs = await AdminLog.find().sort({ createdAt: -1 }).limit(200);
  res.json({ status: true, docs });
}

// Kept for older clients: flips the block state (unblock needs no reason).
async function toggleUser(req, res) {
  const u = await User.findById(req.params.id);
  if (!u) throw new HttpError(404, "User not found");
  req.body = { block: u.status, reason: req.body?.reason || "Blocked by admin" };
  return setUserStatus(req, res);
}

module.exports = {
  stats, listUsers, setUserStatus, toggleUser, createAdmin,
  listTailors, setKyc, listBookings, forceCancel,
  listReviews, deleteReview, getSettings, updateSettings, listLogs,
};

