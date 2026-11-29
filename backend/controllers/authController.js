const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Customer = require("../models/Customer");
const Tailor = require("../models/Tailor");
const sendEmail = require("../utils/sendEmail");
const Setting = require("../models/Setting");
const { HttpError } = require("../middleware/errors");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function sign(user) {
  return jwt.sign({ id: user._id, emailid: user.emailid, utype: user.utype }, process.env.SEC_KEY, { expiresIn: "7d" });
}

async function signup(req, res) {
  const emailid = String(req.body.emailid || "").trim().toLowerCase();
  const { pwd = "", utype, name = "", phone = "", city = "" } = req.body;

  if (!EMAIL_RE.test(emailid)) throw new HttpError(400, "Enter a valid email address");
  if (String(pwd).length < 8) throw new HttpError(400, "Password must be at least 8 characters");
  if (!["Customer", "Tailor"].includes(utype)) throw new HttpError(400, "Choose whether you're a customer or a tailor");
  if (!String(name).trim()) throw new HttpError(400, "Please tell us your name");
  if (utype === "Tailor" && !/^[6-9]\d{9}$/.test(String(phone).trim()))
    throw new HttpError(400, "Tailors need a valid 10-digit mobile number");

  const settings = await Setting.get();
  if (utype === "Customer" && !settings.allowCustomerSignups) throw new HttpError(403, "New customer sign-ups are paused right now. Please try again soon.");
  if (utype === "Tailor" && !settings.allowTailorSignups) throw new HttpError(403, "New studio sign-ups are paused right now. Please try again soon.");

  if (await User.findOne({ emailid })) throw new HttpError(409, "An account with this email already exists");

  const user = await User.create({ emailid, pwd: await bcrypt.hash(pwd, 10), utype, name: name.trim() });

  if (utype === "Customer") {
    await Customer.create({ emailid, name: name.trim(), phone: String(phone).trim(), city: String(city).trim() });
  } else {
    await Tailor.create({ emailid, name: name.trim(), contact: String(phone).trim(), city: String(city).trim() });
  }

  sendEmail(
    emailid,
    "Welcome to The Atelier",
    `Welcome, ${name.split(" ")[0]}`,
    utype === "Tailor"
      ? "Your studio is almost live. Complete your profile and KYC to start receiving bookings from customers nearby."
      : "Your bespoke journey begins now. Discover verified tailors near you, save your measurements once and track every order."
  );

  res.status(201).json({ status: true, msg: "Account created", token: sign(user), doc: user.toJSON() });
}

async function login(req, res) {
  const emailid = String(req.body.emailid || "").trim().toLowerCase();
  const pwd = String(req.body.pwd || "");
  const user = await User.findOne({ emailid });
  if (!user) throw new HttpError(401, "Invalid email or password");

  let ok = false;
  if (user.pwd.startsWith("$2")) {
    ok = await bcrypt.compare(pwd, user.pwd);
  } else if (user.pwd === pwd) {
    // Legacy v1 account stored in plain text — upgrade to a hash on first login.
    ok = true;
    user.pwd = await bcrypt.hash(pwd, 10);
  }
  if (!ok) throw new HttpError(401, "Invalid email or password");
  if (!user.status) {
    throw new HttpError(403, `This account has been blocked${user.blockedReason ? `: ${user.blockedReason}` : ""}. Contact support.`);
  }

  user.lastLogin = new Date();
  await user.save();
  res.json({ status: true, msg: "Login successful", token: sign(user), doc: user.toJSON() });
}

async function me(req, res) {
  const user = await User.findById(req.user.id);
  if (!user || !user.status) throw new HttpError(401, "Account not found");
  res.json({ status: true, doc: user.toJSON() });
}

module.exports = { signup, login, me };
