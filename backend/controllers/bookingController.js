const crypto = require("crypto");
const Booking = require("../models/Booking");
const Tailor = require("../models/Tailor");
const Customer = require("../models/Customer");
const Measurement = require("../models/Measurement");
const sendEmail = require("../utils/sendEmail");
const { HttpError } = require("../middleware/errors");
const { BOOKING_TERMINAL } = require("../utils/constants");
const Setting = require("../models/Setting");

const TAILOR_MOVES = {
  Requested: ["Confirmed", "Declined"],
  Confirmed: ["Stitching"],
  Stitching: ["Trial", "Ready"],
  Trial: ["Stitching", "Ready"],
  Ready: ["Delivered"],
};
const CUSTOMER_MOVES = { Requested: ["Cancelled"], Confirmed: ["Cancelled"] };

const newCode = () => "ATL-" + crypto.randomBytes(3).toString("hex").toUpperCase();

async function create(req, res) {
  const { tailorId, service, fabric, fitting, notes = "", preferredDate, measurementId } = req.body;
  const tailor = await Tailor.findById(tailorId);
  if (!tailor || tailor.blocked) throw new HttpError(404, "This studio isn't available");
  const settings = await Setting.get();
  if (settings.requireKycForBookings && !tailor.verified) throw new HttpError(400, "Only verified studios can take bookings right now");
  if (!tailor.acceptingOrders) throw new HttpError(400, `${tailor.name} isn't taking new orders right now`);
  if (!String(service || "").trim()) throw new HttpError(400, "Choose what you'd like stitched");
  if (fitting === "Home visit" && !tailor.homeVisit) throw new HttpError(400, "This tailor doesn't offer home visits");

  const open = await Booking.countDocuments({
    customerEmail: req.user.emailid, tailor: tailor._id, status: "Requested",
  });
  if (open >= 3) throw new HttpError(429, "You already have 3 pending requests with this tailor");

  const customer = await Customer.findOne({ emailid: req.user.emailid });
  const svc = tailor.services.find((s) => s.name.toLowerCase() === String(service).trim().toLowerCase());

  let measurements = {};
  let measurementLabel = "";
  if (measurementId) {
    const m = await Measurement.findOne({ _id: measurementId, customerEmail: req.user.emailid });
    if (m) { measurements = Object.fromEntries(m.values); measurementLabel = `${m.label} (${m.unit})`; }
  }

  let pref = preferredDate ? new Date(preferredDate) : undefined;
  if (pref && isNaN(pref)) pref = undefined;

  const doc = await Booking.create({
    code: newCode(),
    customerEmail: req.user.emailid,
    customerName: (customer && customer.name) || req.user.emailid.split("@")[0],
    customerPhone: (customer && customer.phone) || "",
    tailor: tailor._id,
    tailorEmail: tailor.emailid,
    tailorName: tailor.name,
    service: String(service).trim(),
    estimatedPrice: svc ? svc.price : 0,
    fabric: fabric === "Tailor sources fabric" ? fabric : "Own fabric",
    fitting: fitting === "Home visit" ? fitting : "Visit studio",
    measurements,
    measurementLabel,
    notes: String(notes).slice(0, 1000),
    preferredDate: pref,
    history: [{ status: "Requested", by: "Customer", note: notes ? String(notes).slice(0, 200) : "" }],
  });

  sendEmail(
    tailor.emailid,
    `New booking request · ${doc.code}`,
    "You have a new booking request",
    `<b>${doc.customerName}</b> wants a <b>${doc.service}</b>. Open your Atelier studio to confirm a quote and delivery date.`
  );

  res.status(201).json({ status: true, msg: "Booking request sent", doc });
}

async function listMine(req, res) {
  const filter = req.user.utype === "Tailor" ? { tailorEmail: req.user.emailid } : { customerEmail: req.user.emailid };
  if (req.query.status) filter.status = req.query.status;
  const docs = await Booking.find(filter).sort({ updatedAt: -1 }).limit(200);
  res.json({ status: true, docs });
}

async function getOne(req, res) {
  const doc = await Booking.findById(req.params.id);
  if (!doc) throw new HttpError(404, "Booking not found");
  const mine = doc.customerEmail === req.user.emailid || doc.tailorEmail === req.user.emailid || req.user.utype === "Admin";
  if (!mine) throw new HttpError(404, "Booking not found");
  res.json({ status: true, doc });
}

async function updateStatus(req, res) {
  const doc = await Booking.findById(req.params.id);
  if (!doc) throw new HttpError(404, "Booking not found");

  const { status, note = "", quote, dueDate } = req.body;
  const role = req.user.utype;
  const isTailor = role === "Tailor" && doc.tailorEmail === req.user.emailid;
  const isCustomer = role === "Customer" && doc.customerEmail === req.user.emailid;
  if (!isTailor && !isCustomer) throw new HttpError(404, "Booking not found");

  const moves = (isTailor ? TAILOR_MOVES : CUSTOMER_MOVES)[doc.status] || [];
  if (!moves.includes(status)) throw new HttpError(400, `Can't move an order from ${doc.status} to ${status}`);

  if (status === "Confirmed") {
    const q = Number(quote);
    const d = new Date(dueDate);
    if (!q || q <= 0) throw new HttpError(400, "Add your price quote to confirm");
    if (!dueDate || isNaN(d) || d < new Date(new Date().toDateString())) throw new HttpError(400, "Pick a delivery date in the future");
    doc.quote = q;
    doc.dueDate = d;
  }

  doc.status = status;
  doc.history.push({ status, by: isTailor ? "Tailor" : "Customer", note: String(note).slice(0, 300) });
  await doc.save();

  if (status === "Delivered") await Tailor.updateOne({ _id: doc.tailor }, { $inc: { ordersCompleted: 1 } });

  const to = isTailor ? doc.customerEmail : doc.tailorEmail;
  sendEmail(to, `Order ${doc.code} · ${status}`, `Your ${doc.service} is now ${status}`,
    `Order <b>${doc.code}</b> was updated to <b>${status}</b>${note ? ` — “${note}”` : ""}.`);

  res.json({ status: true, msg: `Order marked ${status}`, doc });
}

async function addNote(req, res) {
  const doc = await Booking.findById(req.params.id);
  if (!doc) throw new HttpError(404, "Booking not found");
  const by = doc.tailorEmail === req.user.emailid ? "Tailor" : doc.customerEmail === req.user.emailid ? "Customer" : null;
  if (!by) throw new HttpError(404, "Booking not found");
  if (BOOKING_TERMINAL.includes(doc.status)) throw new HttpError(400, "This order is closed");
  const note = String(req.body.note || "").trim().slice(0, 300);
  if (!note) throw new HttpError(400, "Write a message first");
  doc.history.push({ status: doc.status, by, note });
  await doc.save();
  res.json({ status: true, doc });
}

// Summary numbers for whichever dashboard is asking.
async function summary(req, res) {
  const isTailor = req.user.utype === "Tailor";
  const docs = await Booking.find(isTailor ? { tailorEmail: req.user.emailid } : { customerEmail: req.user.emailid });
  const byStatus = {};
  docs.forEach((d) => { byStatus[d.status] = (byStatus[d.status] || 0) + 1; });
  const active = docs.filter((d) => !BOOKING_TERMINAL.includes(d.status));
  const delivered = docs.filter((d) => d.status === "Delivered");
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const value = (arr) => arr.reduce((s, d) => s + (d.quote || d.estimatedPrice || 0), 0);

  // Last 6 months of delivered value for the chart
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const inMonth = delivered.filter((d) => d.updatedAt >= start && d.updatedAt < end);
    months.push({ month: start.toLocaleString("en-IN", { month: "short" }), value: value(inMonth), orders: inMonth.length });
  }

  const upcoming = active
    .filter((d) => d.dueDate)
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, 5)
    .map((d) => ({ _id: d._id, code: d.code, service: d.service, dueDate: d.dueDate, status: d.status, name: isTailor ? d.customerName : d.tailorName }));

  res.json({
    status: true,
    total: docs.length,
    active: active.length,
    delivered: delivered.length,
    requested: byStatus.Requested || 0,
    byStatus,
    lifetimeValue: value(delivered),
    monthValue: value(delivered.filter((d) => d.updatedAt >= monthStart)),
    pipelineValue: value(active.filter((d) => d.status !== "Requested")),
    uniqueClients: new Set(docs.map((d) => d.customerEmail)).size,
    months,
    upcoming,
  });
}

module.exports = { create, listMine, getOne, updateStatus, addNote, summary };
