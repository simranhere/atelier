const Tailor = require("../models/Tailor");
const Review = require("../models/Review");
const Booking = require("../models/Booking");
const { uploadFile } = require("../utils/upload");
const { HttpError } = require("../middleware/errors");

const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const EDITABLE = [
  "name", "contact", "dob", "gender", "address", "city", "category", "specialty", "since", "worktype",
  "shopAddress", "shopCity", "bio", "social", "otherInfo",
];

// ───────────────────────── Tailor (self) ─────────────────────────

async function getMyProfile(req, res) {
  const doc = await Tailor.findOne({ emailid: req.user.emailid });
  if (!doc) throw new HttpError(404, "Studio profile not found");
  res.json({ status: true, doc });
}

async function updateMyProfile(req, res) {
  const doc = await Tailor.findOne({ emailid: req.user.emailid });
  if (!doc) throw new HttpError(404, "Studio profile not found");

  EDITABLE.forEach((f) => { if (req.body[f] !== undefined) doc[f] = String(req.body[f]).trim(); });
  if (doc.contact && !/^[6-9]\d{9}$/.test(doc.contact)) throw new HttpError(400, "Enter a valid 10-digit mobile number");

  if (req.body.homeVisit !== undefined) doc.homeVisit = String(req.body.homeVisit) === "true";
  if (req.body.acceptingOrders !== undefined) doc.acceptingOrders = String(req.body.acceptingOrders) === "true";
  if (req.body.languages !== undefined) {
    doc.languages = String(req.body.languages).split(",").map((s) => s.trim()).filter(Boolean);
  }
  if (req.body.services !== undefined) {
    let services = req.body.services;
    if (typeof services === "string") {
      try { services = JSON.parse(services); } catch { throw new HttpError(400, "Invalid services list"); }
    }
    doc.services = (services || [])
      .filter((s) => s && String(s.name || "").trim() && Number(s.price) >= 0)
      .map((s) => ({ name: String(s.name).trim(), price: Number(s.price), days: Math.max(1, Number(s.days) || 7) }));
  }
  if (req.body.removePortfolio !== undefined) {
    const remove = [].concat(req.body.removePortfolio);
    doc.portfolio = doc.portfolio.filter((u) => !remove.includes(u));
  }

  const files = req.files || {};
  if (files.profilepic) doc.profilepic = await uploadFile(files.profilepic, "tailors");
  if (files.portfolio) {
    const list = [].concat(files.portfolio).slice(0, 8);
    for (const f of list) doc.portfolio.push(await uploadFile(f, "portfolio"));
    doc.portfolio = doc.portfolio.slice(-12);
  }
  if (files.aadharcard) {
    doc.aadharcard = await uploadFile(files.aadharcard, "kyc");
    if (doc.kycStatus !== "Verified") doc.kycStatus = "Pending";
  }
  if (req.body.aadharno) {
    const digits = String(req.body.aadharno).replace(/\D/g, "");
    if (digits.length !== 12) throw new HttpError(400, "Aadhaar number must have 12 digits");
    doc.aadharMasked = `XXXX-XXXX-${digits.slice(-4)}`;
    if (doc.kycStatus === "None") doc.kycStatus = "Pending";
  }

  await doc.save();
  res.json({ status: true, msg: "Studio profile saved", doc });
}

// OCR an Aadhaar card image to pre-fill KYC fields. The full number is returned to the
// tailor's own browser only so they can confirm it — it is never stored unmasked.
async function extractAadhaar(req, res) {
  if (!req.files || !req.files.aadharcard) throw new HttpError(400, "Upload an image of your Aadhaar card");
  const file = req.files.aadharcard;
    if (!/^image\/(jpeg|png)$/.test(file.mimetype)) throw new HttpError(400, "OCR works on JPG or PNG images only");

  const { createWorker } = require("tesseract.js");
  let text = "";
  let worker;
  try {
    worker = await createWorker("eng", 1, { errorHandler: () => {} });
    const { data } = await worker.recognize(file.tempFilePath);
    text = data.text || "";
  } catch (e) {
    console.warn("Aadhaar OCR failed:", e && e.message ? e.message : e);
    throw new HttpError(422, "Couldn't read that image. Upload a clear JPG or PNG, or type the number in manually.");
  } finally {
    if (worker) await worker.terminate().catch(() => {});
  }

  const num = (text.match(/\b\d{4}\s?\d{4}\s?\d{4}\b/) || [""])[0].replace(/\s/g, "");
  const dobM = text.match(/(\d{2})[/-](\d{2})[/-](\d{4})/);
  const gender = /female/i.test(text) ? "Female" : /male/i.test(text) ? "Male" : "";

  res.json({
    status: true,
    aadhaarno: num,
    masked: num ? `XXXX-XXXX-${num.slice(-4)}` : "",
    dob: dobM ? `${dobM[3]}-${dobM[2]}-${dobM[1]}` : "",
    gender,
  });
}

async function myReviews(req, res) {
  const t = await Tailor.findOne({ emailid: req.user.emailid });
  if (!t) throw new HttpError(404, "Studio profile not found");
  const docs = await Review.find({ tailor: t._id }).sort({ createdAt: -1 });
  res.json({ status: true, docs, rating: t.rating, reviewCount: t.reviewCount });
}

async function replyToReview(req, res) {
  const t = await Tailor.findOne({ emailid: req.user.emailid });
  const r = await Review.findOne({ _id: req.params.id, tailor: t && t._id });
  if (!r) throw new HttpError(404, "Review not found");
  r.reply = String(req.body.reply || "").trim().slice(0, 500);
  await r.save();
  res.json({ status: true, msg: "Reply posted", doc: r });
}

// ───────────────────────── Public discovery ─────────────────────────

async function search(req, res) {
  const { city, category, specialty, q, sort = "recommended", verified, homeVisit } = req.query;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 9));

  const and = [{ name: { $ne: "" } }, { blocked: { $ne: true } }];
  if (city && city.trim()) {
    const rx = new RegExp(esc(city.trim()), "i");
    and.push({ $or: [{ city: rx }, { shopCity: rx }] });
  }
  if (category && category.trim()) and.push({ category: { $in: [category.trim(), "Unisex"] } });
  if (specialty && specialty.trim()) {
    const rx = new RegExp(esc(specialty.trim()), "i");
    and.push({ $or: [{ specialty: rx }, { "services.name": rx }] });
  }
  if (q && q.trim()) {
    const rx = new RegExp(esc(q.trim()), "i");
    and.push({ $or: [{ name: rx }, { specialty: rx }, { "services.name": rx }, { city: rx }] });
  }
  if (verified === "true") and.push({ verified: true });
  if (homeVisit === "true") and.push({ homeVisit: true });
  const filter = { $and: and };

  const sorts = {
    recommended: { verified: -1, rating: -1, reviewCount: -1, _id: 1 },
    rating: { rating: -1, reviewCount: -1, _id: 1 },
    price: { startingPrice: 1, _id: 1 },
    experience: { since: 1, _id: 1 },
    newest: { createdAt: -1, _id: 1 },
  };

  const [total, docs] = await Promise.all([
    Tailor.countDocuments(filter),
    Tailor.find(filter).sort(sorts[sort] || sorts.recommended).skip((page - 1) * limit).limit(limit),
  ]);

  res.json({ status: true, docs: docs.map((d) => d.toPublic()), total, page, totalPages: Math.max(1, Math.ceil(total / limit)) });
}

async function getPublicProfile(req, res) {
  const t = await Tailor.findById(req.params.id);
  if (!t || t.blocked) throw new HttpError(404, "This studio isn't available");
  const reviews = await Review.find({ tailor: t._id }).sort({ createdAt: -1 }).limit(30);

  // Distribution for the rating bar chart
  const dist = [5, 4, 3, 2, 1].map((s) => ({ star: s, count: reviews.filter((r) => r.star === s).length }));

  const pub = t.toPublic();
  // Contact is only revealed to a customer who already has an active booking with this tailor.
  let canContact = false;
  if (req.user && req.user.utype === "Customer") {
    canContact = !!(await Booking.findOne({
      tailor: t._id, customerEmail: req.user.emailid, status: { $nin: ["Declined", "Cancelled"] },
    }));
  }
  if (!canContact) pub.contact = pub.contact ? `${pub.contact.slice(0, 2)}XXXXXX${pub.contact.slice(-2)}` : "";

  res.json({ status: true, doc: pub, reviews, distribution: dist, canContact });
}

async function cities(_req, res) {
  const [a, b] = await Promise.all([Tailor.distinct("city", { blocked: { $ne: true } }), Tailor.distinct("shopCity", { blocked: { $ne: true } })]);
  const set = new Map();
  [...a, ...b].map((c) => String(c || "").trim()).filter(Boolean).forEach((c) => set.set(c.toLowerCase(), c));
  res.json({ status: true, cities: [...set.values()].sort((x, y) => x.localeCompare(y)) });
}

async function specialties(req, res) {
  const filter = req.query.category ? { category: { $in: [req.query.category, "Unisex"] } } : {};
  const docs = await Tailor.find(filter).select("specialty services.name");
  const set = new Map();
  docs.forEach((d) => {
    [d.specialty, ...(d.services || []).map((s) => s.name)]
      .map((s) => String(s || "").trim()).filter(Boolean)
      .forEach((s) => set.set(s.toLowerCase(), s));
  });
  res.json({ status: true, specialties: [...set.values()].sort((x, y) => x.localeCompare(y)) });
}

module.exports = {
  getMyProfile, updateMyProfile, extractAadhaar, myReviews, replyToReview,
  search, getPublicProfile, cities, specialties,
};
