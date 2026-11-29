const Review = require("../models/Review");
const Tailor = require("../models/Tailor");
const Booking = require("../models/Booking");
const Customer = require("../models/Customer");
const { HttpError } = require("../middleware/errors");

async function recomputeRating(tailorId) {
  const all = await Review.find({ tailor: tailorId }).select("star");
  const count = all.length;
  const avg = count ? all.reduce((s, r) => s + r.star, 0) / count : 0;
  await Tailor.updateOne({ _id: tailorId }, { $set: { rating: Math.round(avg * 10) / 10, reviewCount: count } });
}

// Only customers with a delivered order can review — keeps ratings honest.
async function upsert(req, res) {
  const { tailorId, star, review } = req.body;
  const s = Number(star);
  if (!(s >= 1 && s <= 5)) throw new HttpError(400, "Pick a rating from 1 to 5 stars");
  if (String(review || "").trim().length < 10) throw new HttpError(400, "Tell others a little more (at least 10 characters)");

  const tailor = await Tailor.findById(tailorId);
  if (!tailor) throw new HttpError(404, "Tailor not found");

  const booking = await Booking.findOne({ tailor: tailor._id, customerEmail: req.user.emailid, status: "Delivered" }).sort({ updatedAt: -1 });
  if (!booking) throw new HttpError(403, "You can review a tailor once an order with them is delivered");

  const customer = await Customer.findOne({ emailid: req.user.emailid });
  const name = (customer && customer.name) || req.user.emailid.split("@")[0];
  const short = name.split(" ").length > 1 ? `${name.split(" ")[0]} ${name.split(" ").slice(-1)[0][0]}.` : name;

  const doc = await Review.findOneAndUpdate(
    { tailor: tailor._id, customerEmail: req.user.emailid },
    { $set: { star: s, review: String(review).trim(), customerName: short, booking: booking._id, service: booking.service, verifiedOrder: true } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  await Booking.updateMany({ tailor: tailor._id, customerEmail: req.user.emailid, status: "Delivered" }, { $set: { reviewed: true } });
  await recomputeRating(tailor._id);

  res.json({ status: true, msg: "Thanks — your review is live", doc });
}

async function listForTailor(req, res) {
  const docs = await Review.find({ tailor: req.params.tailorId }).sort({ createdAt: -1 }).limit(50);
  res.json({ status: true, docs });
}

async function mine(req, res) {
  const docs = await Review.find({ customerEmail: req.user.emailid }).sort({ updatedAt: -1 });
  res.json({ status: true, docs });
}

module.exports = { upsert, listForTailor, mine, recomputeRating };
