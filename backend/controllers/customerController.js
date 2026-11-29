const Customer = require("../models/Customer");
const Tailor = require("../models/Tailor");
const Measurement = require("../models/Measurement");
const { uploadFile } = require("../utils/upload");
const { HttpError } = require("../middleware/errors");

async function getProfile(req, res) {
  let doc = await Customer.findOne({ emailid: req.user.emailid });
  if (!doc) doc = await Customer.create({ emailid: req.user.emailid });
  res.json({ status: true, doc });
}

async function updateProfile(req, res) {
  const fields = ["name", "phone", "address", "city", "state", "gender"];
  const update = {};
  fields.forEach((f) => { if (req.body[f] !== undefined) update[f] = String(req.body[f]).trim(); });
  if (update.phone && !/^[6-9]\d{9}$/.test(update.phone)) throw new HttpError(400, "Enter a valid 10-digit mobile number");
  if (req.files && req.files.profilepic) update.profilepic = await uploadFile(req.files.profilepic, "customers");

  const doc = await Customer.findOneAndUpdate({ emailid: req.user.emailid }, { $set: update }, { new: true, upsert: true });
  res.json({ status: true, msg: "Profile updated", doc });
}

async function toggleSaved(req, res) {
  const tailor = await Tailor.findById(req.params.tailorId);
  if (!tailor) throw new HttpError(404, "Tailor not found");
  const c = await Customer.findOne({ emailid: req.user.emailid });
  if (!c) throw new HttpError(404, "Profile not found");
  const idx = c.savedTailors.findIndex((t) => String(t) === String(tailor._id));
  if (idx >= 0) c.savedTailors.splice(idx, 1);
  else c.savedTailors.push(tailor._id);
  await c.save();
  res.json({ status: true, saved: idx < 0, savedTailors: c.savedTailors });
}

async function getSaved(req, res) {
  const c = await Customer.findOne({ emailid: req.user.emailid });
  const ids = c ? c.savedTailors : [];
  const docs = ids.length ? await Tailor.find({ _id: { $in: ids } }) : [];
  res.json({ status: true, docs: docs.map((d) => d.toPublic()) });
}

// ── Measurement profiles ──
async function listMeasurements(req, res) {
  const docs = await Measurement.find({ customerEmail: req.user.emailid }).sort({ updatedAt: -1 });
  res.json({ status: true, docs });
}

async function saveMeasurement(req, res) {
  const { label, unit = "in", values = {} } = req.body;
  if (!String(label || "").trim()) throw new HttpError(400, "Give this measurement profile a name");
  const clean = {};
  Object.entries(values).forEach(([k, v]) => { if (String(v).trim()) clean[k] = String(v).trim(); });

  let doc;
  if (req.params.id) {
    doc = await Measurement.findOneAndUpdate(
      { _id: req.params.id, customerEmail: req.user.emailid },
      { $set: { label: label.trim(), unit, values: clean } },
      { new: true }
    );
    if (!doc) throw new HttpError(404, "Measurement profile not found");
  } else {
    doc = await Measurement.create({ customerEmail: req.user.emailid, label: label.trim(), unit, values: clean });
  }
  res.json({ status: true, msg: "Measurements saved", doc });
}

async function deleteMeasurement(req, res) {
  await Measurement.deleteOne({ _id: req.params.id, customerEmail: req.user.emailid });
  res.json({ status: true, msg: "Deleted" });
}

module.exports = { getProfile, updateProfile, toggleSaved, getSaved, listMeasurements, saveMeasurement, deleteMeasurement };
