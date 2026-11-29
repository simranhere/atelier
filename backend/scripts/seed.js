/**
 * Seeds realistic demo data so the platform can be showcased end-to-end.
 *   npm run seed
 * Only touches accounts on the @demo.atelier.in domain (plus the admin account), so it is safe
 * to run against a database that already has real users.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const User = require("../models/User");
const Customer = require("../models/Customer");
const Tailor = require("../models/Tailor");
const Booking = require("../models/Booking");
const Review = require("../models/Review");
const Measurement = require("../models/Measurement");
const { recomputeRating } = require("../controllers/reviewController");
const AdminLog = require("../models/AdminLog");
const Setting = require("../models/Setting");

const D = "@demo.atelier.in";
const PASS = "Demo@1234";
const ADMIN = { emailid: "admin@theatelier.in", pwd: "Admin@1234", name: "Atelier Ops" };

const daysAgo = (n) => new Date(Date.now() - n * 864e5);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const TAILORS = [
  { slug: "razia", name: "Razia Begum Couture", city: "Patiala", category: "Women", specialty: "Bridal & Ethnic Wear", since: "2006", worktype: "Boutique", homeVisit: true, languages: ["Punjabi", "Hindi", "Urdu"], bio: "Three generations of hand embroidery. Known across Patiala for phulkari-inspired bridal lehengas and perfectly fitted blouses.", services: [["Bridal Lehenga", 18000, 21], ["Designer Blouse", 1500, 6], ["Salwar Suit", 1200, 5], ["Anarkali", 2800, 8]] },
  { slug: "suresh", name: "Suresh Tailors", city: "Patiala", category: "Men", specialty: "Suits & Formal Wear", since: "1998", worktype: "Shop", homeVisit: false, languages: ["Punjabi", "Hindi", "English"], bio: "Sharp, structured tailoring for the boardroom and the baraat. Half-canvas suits cut by hand.", services: [["3-Piece Suit", 9500, 12], ["Blazer", 5200, 9], ["Formal Shirt", 850, 4], ["Trousers", 900, 4]] },
  { slug: "harjeet", name: "Harjeet Singh & Sons", city: "Amritsar", category: "Men", specialty: "Sherwani & Achkan", since: "1989", worktype: "Shop", homeVisit: true, languages: ["Punjabi", "Hindi"], bio: "Wedding sherwanis with hand-done zardozi, stitched in our workshop near the Golden Temple.", services: [["Sherwani", 14000, 18], ["Achkan", 9000, 14], ["Kurta Pyjama", 1800, 5], ["Nehru Jacket", 2600, 7]] },
  { slug: "meena", name: "Meena's Studio", city: "Chandigarh", category: "Women", specialty: "Indo-Western & Gowns", since: "2014", worktype: "Home studio", homeVisit: true, languages: ["Hindi", "English"], bio: "NIFT-trained designer making modern silhouettes — co-ord sets, gowns and fusion wear — from a sunny Sector 35 studio.", services: [["Evening Gown", 7500, 12], ["Co-ord Set", 3200, 7], ["Designer Blouse", 1800, 6], ["Kurti", 900, 4]] },
  { slug: "abdul", name: "Abdul Rehman Darzi", city: "Ludhiana", category: "Unisex", specialty: "Alterations & Repairs", since: "2001", worktype: "Shop", homeVisit: false, languages: ["Punjabi", "Hindi", "Urdu"], bio: "Same-day alterations, zips, hems and resizing. If it's stitched, I can fix it.", services: [["Alteration", 150, 1], ["Hemming", 120, 1], ["Kurta Pyjama", 1400, 4], ["Trousers", 700, 3]] },
  { slug: "kavya", name: "Kavya Kids Atelier", city: "Chandigarh", category: "Kids", specialty: "Kidswear & Occasion Wear", since: "2018", worktype: "Home studio", homeVisit: true, languages: ["Hindi", "English", "Punjabi"], bio: "Soft fabrics, room-to-grow seams and festive outfits that kids actually want to wear.", services: [["Kids Lehenga", 2200, 7], ["Kids Kurta Set", 1100, 5], ["Party Frock", 1500, 6], ["School Uniform", 650, 4]] },
  { slug: "gurpreet", name: "Gurpreet Boutique", city: "Ludhiana", category: "Women", specialty: "Punjabi Suits & Phulkari", since: "2010", worktype: "Boutique", homeVisit: false, languages: ["Punjabi", "Hindi"], bio: "Patiala salwars, phulkari dupattas and everyday suits with impeccable finishing.", services: [["Patiala Salwar Suit", 1400, 5], ["Phulkari Dupatta", 3500, 10], ["Designer Blouse", 1200, 5], ["Kurti", 700, 3]] },
  { slug: "vikram", name: "Vikram Bespoke", city: "Delhi", category: "Men", specialty: "Bespoke Shirts & Linen", since: "2012", worktype: "Boutique", homeVisit: true, languages: ["Hindi", "English"], bio: "Made-to-measure shirts with 40+ collar options and Italian & Indian linen in stock.", services: [["Bespoke Shirt", 1900, 6], ["Linen Kurta", 2400, 6], ["Bandhgala", 8500, 12], ["Chinos", 1600, 5]] },
  { slug: "lakshmi", name: "Lakshmi Silk Stitchers", city: "Jaipur", category: "Women", specialty: "Saree Blouses & Silk", since: "2003", worktype: "Shop", homeVisit: false, languages: ["Hindi", "Rajasthani"], bio: "Silk specialists — saree blouses, fall-pico and lehengas in Banarasi and Bandhej.", services: [["Saree Blouse", 1100, 5], ["Fall & Pico", 250, 2], ["Lehenga", 9500, 15], ["Anarkali", 2600, 8]] },
  { slug: "imran", name: "Imran Fashion House", city: "Amritsar", category: "Unisex", specialty: "Everyday Stitching", since: "2015", worktype: "Shop", homeVisit: true, languages: ["Punjabi", "Hindi"], bio: "Honest prices, on-time delivery. Kurtas, suits, shirts and alterations for the whole family.", services: [["Kurta Pyjama", 1200, 4], ["Salwar Suit", 950, 4], ["Formal Shirt", 700, 4], ["Alteration", 120, 1]] },
  { slug: "neha", name: "Neha Drapes", city: "Delhi", category: "Women", specialty: "Lehengas & Reception Wear", since: "2016", worktype: "Home studio", homeVisit: true, languages: ["Hindi", "English"], bio: "Reception lehengas, drape sarees and custom bridal trousseau planning.", services: [["Reception Lehenga", 16000, 20], ["Drape Saree", 6500, 10], ["Designer Blouse", 2000, 6]] },
  { slug: "baldev", name: "Baldev Master Ji", city: "Patiala", category: "Men", specialty: "Pathani & Kurta", since: "1985", worktype: "Shop", homeVisit: false, languages: ["Punjabi"], bio: "Forty years of Pathani suits and Patiala kurtas. Ask anyone in Adalat Bazaar.", services: [["Pathani Suit", 1600, 5], ["Kurta Pyjama", 1300, 4], ["Waistcoat", 1800, 6]] },
];

const CUSTOMERS = [
  ["ananya", "Ananya Sharma", "Patiala", "Female"], ["rohan", "Rohan Mehta", "Patiala", "Male"],
  ["aisha", "Aisha Khan", "Amritsar", "Female"], ["karan", "Karan Gill", "Ludhiana", "Male"],
  ["priya", "Priya Verma", "Chandigarh", "Female"], ["arjun", "Arjun Bedi", "Delhi", "Male"],
  ["simran", "Simran Kaur", "Patiala", "Female"], ["dev", "Dev Malhotra", "Jaipur", "Male"],
  ["isha", "Isha Bansal", "Chandigarh", "Female"], ["manav", "Manav Arora", "Delhi", "Male"],
];

const REVIEWS = [
  [5, "Absolutely stunning work — the fit was perfect at the very first trial."],
  [5, "Delivered two days early and the finishing is better than store-bought. Highly recommend."],
  [5, "Understood exactly what I wanted from a single reference photo. Will come back for sure."],
  [4, "Great stitching and fair price. One small alteration needed, which was done the same day."],
  [5, "Professional, punctual and genuinely talented. The order tracking made it stress-free."],
  [4, "Lovely craftsmanship. Took a little longer than quoted but kept me updated throughout."],
  [5, "My wedding outfit got so many compliments. Worth every rupee."],
  [3, "Good work overall, but I had to follow up a couple of times on the delivery date."],
];

async function run() {
  await mongoose.connect(process.env.MONGODB_URL);
  console.log("Connected. Clearing previous demo data…");

  const demoRx = new RegExp(`${D.replace(/\./g, "\\.")}$`);
  const oldTailors = await Tailor.find({ emailid: demoRx }).select("_id");
  await Promise.all([
    User.deleteMany({ emailid: demoRx }), Customer.deleteMany({ emailid: demoRx }),
    Tailor.deleteMany({ emailid: demoRx }), Booking.deleteMany({ customerEmail: demoRx }),
    Review.deleteMany({ customerEmail: demoRx }), Measurement.deleteMany({ customerEmail: demoRx }),
  ]);
  if (oldTailors.length) await Booking.deleteMany({ tailor: { $in: oldTailors.map((t) => t._id) } });

  const hash = await bcrypt.hash(PASS, 10);

  // Admin
  await User.deleteOne({ emailid: ADMIN.emailid });
  await User.create({ emailid: ADMIN.emailid, pwd: await bcrypt.hash(ADMIN.pwd, 10), utype: "Admin", name: ADMIN.name, dos: daysAgo(120) });

  // Tailors
  const tailors = [];
  for (const [i, t] of TAILORS.entries()) {
    const emailid = `${t.slug}${D}`;
    await User.create({ emailid, pwd: hash, utype: "Tailor", name: t.name, dos: daysAgo(150 - i * 9) });
    const doc = new Tailor({
      emailid, name: t.name, city: t.city, category: t.category, specialty: t.specialty, since: t.since,
      worktype: t.worktype, homeVisit: t.homeVisit, languages: t.languages, bio: t.bio,
      contact: `9${String(810000000 + i * 1371337).slice(0, 9)}`,
      shopAddress: `${pick(["Shop 14", "SCO 22", "Plot 7", "Kothi 118", "Booth 31"])}, ${pick(["Main Bazaar", "Sector 17", "Mall Road", "Model Town", "Leela Bhawan"])}`,
      shopCity: t.city, gender: i % 3 === 0 ? "Female" : "Male",
      services: t.services.map(([name, price, days]) => ({ name, price, days })),
      verified: i !== 9 && i !== 11, kycStatus: i === 9 || i === 11 ? "Pending" : "Verified",
      aadharMasked: `XXXX-XXXX-${String(1000 + i * 731).slice(-4)}`,
      createdAt: daysAgo(150 - i * 9),
    });
    await doc.save();
    tailors.push(doc);
  }

  // One extra tailor that just signed up — shows the onboarding/KYC queue in admin
  await User.create({ emailid: `newstudio${D}`, pwd: hash, utype: "Tailor", name: "Jaspreet Stitch Studio", dos: daysAgo(1) });
  await Tailor.create({ emailid: `newstudio${D}`, name: "Jaspreet Stitch Studio", city: "Patiala", contact: "9876501234", kycStatus: "Pending", category: "Women", specialty: "Suits", services: [{ name: "Salwar Suit", price: 1000, days: 5 }] });

  // Customers
  const customers = [];
  for (const [i, [slug, name, city, gender]] of CUSTOMERS.entries()) {
    const emailid = `${slug}${D}`;
    await User.create({ emailid, pwd: hash, utype: "Customer", name, dos: daysAgo(100 - i * 8) });
    customers.push(await Customer.create({ emailid, name, city, gender, phone: `98${String(14000000 + i * 271828).slice(0, 8)}`, address: `House ${12 + i * 7}, ${city}` }));
  }

  // Measurement profiles for the hero demo customer
  await Measurement.create({ customerEmail: `ananya${D}`, label: "My kurta / suit", unit: "in", values: { Bust: "34", Waist: "28", Hip: "37", Shoulder: "14.5", "Sleeve length": "22", "Kurta length": "40", Neck: "13" } });
  await Measurement.create({ customerEmail: `ananya${D}`, label: "Blouse", unit: "in", values: { Bust: "34", "Under bust": "29", Shoulder: "14", "Blouse length": "14.5", "Sleeve length": "10", Armhole: "15" } });
  await Measurement.create({ customerEmail: `rohan${D}`, label: "Formal suit", unit: "in", values: { Chest: "40", Waist: "34", Shoulder: "18", "Sleeve length": "25", "Jacket length": "30", Inseam: "31", Neck: "15.5" } });

  // Bookings — spread over the last ~6 months, weighted towards delivered
  const flow = ["Requested", "Confirmed", "Stitching", "Trial", "Ready", "Delivered"];
  let n = 0;
  const reviewed = new Set();
  for (const t of tailors) {
    const count = 3 + Math.floor(Math.random() * 4);
    for (let k = 0; k < count; k++) {
      const c = k === 0 && (t.city === "Patiala") ? customers[0] : pick(customers);
      const svc = pick(t.services);
      const age = 5 + Math.floor(Math.random() * 170);
      const r = Math.random();
      const status = age > 30 ? (r < 0.85 ? "Delivered" : r < 0.93 ? "Cancelled" : "Declined") : pick(flow);
      const quote = Math.round((svc.price * (0.95 + Math.random() * 0.3)) / 50) * 50;
      const created = daysAgo(age);
      const idx = flow.indexOf(status);
      const history = [{ status: "Requested", by: "Customer", at: created }];
      if (status === "Declined") history.push({ status, by: "Tailor", at: daysAgo(age - 1), note: "Fully booked for those dates, sorry!" });
      else if (status === "Cancelled") history.push({ status, by: "Customer", at: daysAgo(age - 1), note: "Plans changed" });
      else for (let s = 1; s <= idx; s++) history.push({ status: flow[s], by: "Tailor", at: daysAgo(Math.max(0, age - s * Math.max(1, Math.floor(svc.days / 4)))), note: s === 1 ? "Quote confirmed — see you for measurements" : s === 3 ? "Trial ready, please visit this week" : "" });

      const b = await Booking.create({
        code: "ATL-" + crypto.randomBytes(3).toString("hex").toUpperCase(),
        customerEmail: c.emailid, customerName: c.name, customerPhone: c.phone,
        tailor: t._id, tailorEmail: t.emailid, tailorName: t.name,
        service: svc.name, estimatedPrice: svc.price,
        quote: idx >= 1 || status === "Delivered" ? quote : 0,
        dueDate: idx >= 1 ? daysAgo(age - svc.days - 2) : undefined,
        fabric: Math.random() < 0.7 ? "Own fabric" : "Tailor sources fabric",
        fitting: t.homeVisit && Math.random() < 0.4 ? "Home visit" : "Visit studio",
        preferredDate: daysAgo(age - 2),
        notes: pick(["", "Need it before the wedding on the 14th", "Reference photo shared on WhatsApp", "Slightly loose fit please", "Matching dupatta if possible"]),
        status, history,
        createdAt: created,
      });
      // Make updatedAt reflect the last history entry (so revenue lands in the right month)
      await Booking.collection.updateOne({ _id: b._id }, { $set: { createdAt: created, updatedAt: history[history.length - 1].at } });

      if (status === "Delivered") {
        await Tailor.updateOne({ _id: t._id }, { $inc: { ordersCompleted: 1 } });
        const key = `${t._id}-${c.emailid}`;
        if (!reviewed.has(key) && Math.random() < 0.85) {
          reviewed.add(key);
          const [star, text] = pick(REVIEWS);
          const short = `${c.name.split(" ")[0]} ${c.name.split(" ")[1][0]}.`;
          const rv = await Review.create({ tailor: t._id, customerEmail: c.emailid, customerName: short, booking: b._id, service: svc.name, star, review: text, verifiedOrder: true,
            reply: Math.random() < 0.35 ? "Thank you so much! It was a pleasure stitching for you." : "" });
          await Review.collection.updateOne({ _id: rv._id }, { $set: { createdAt: daysAgo(age - svc.days - 3) } });
          await Booking.updateOne({ _id: b._id }, { $set: { reviewed: true } });
        }
      }
      n++;
    }
    await recomputeRating(t._id);
  }

  // Guarantee the demo customer has a live order to track in the pitch
  const razia = tailors[0];
  const live = await Booking.create({
    code: "ATL-DEMO01", customerEmail: `ananya${D}`, customerName: "Ananya Sharma", customerPhone: customers[0].phone,
    tailor: razia._id, tailorEmail: razia.emailid, tailorName: razia.name, service: "Designer Blouse", estimatedPrice: 1500, quote: 1650,
    dueDate: daysAgo(-5), fabric: "Own fabric", fitting: "Visit studio", measurementLabel: "Blouse (in)",
    measurements: { Bust: "34", "Under bust": "29", Shoulder: "14", "Blouse length": "14.5", "Sleeve length": "10", Armhole: "15" },
    notes: "Boat neck, elbow sleeves with latkans", status: "Stitching",
    history: [
      { status: "Requested", by: "Customer", at: daysAgo(6), note: "Boat neck, elbow sleeves with latkans" },
      { status: "Confirmed", by: "Tailor", at: daysAgo(5), note: "Quote ₹1,650 incl. latkans. Measurements on file look good!" },
      { status: "Stitching", by: "Tailor", at: daysAgo(2), note: "Cutting done, embroidery on the sleeves started" },
    ],
  });
  await Booking.create({
    code: "ATL-DEMO02", customerEmail: `rohan${D}`, customerName: "Rohan Mehta", customerPhone: customers[1].phone,
    tailor: razia._id, tailorEmail: razia.emailid, tailorName: razia.name, service: "Anarkali", estimatedPrice: 2800,
    fabric: "Tailor sources fabric", fitting: "Home visit", notes: "For my sister's engagement — pastel shades", status: "Requested",
    preferredDate: daysAgo(-3), history: [{ status: "Requested", by: "Customer", at: daysAgo(0.2), note: "For my sister's engagement — pastel shades" }],
  });
  void live;

  // Admin console demo state: one blocked account, settings and a short audit trail
  await User.updateOne({ emailid: `manav${D}` }, { $set: { status: false, blockedReason: "Repeated fake booking requests", blockedAt: daysAgo(3), blockedBy: ADMIN.emailid } });
  await Setting.deleteMany({});
  await Setting.create({ key: "platform", platformFeePercent: 8, announcement: "" });
  await AdminLog.deleteMany({ admin: ADMIN.emailid });
  await AdminLog.insertMany([
    { admin: ADMIN.emailid, action: "kyc.verify", target: "Razia Begum Couture", createdAt: daysAgo(40) },
    { admin: ADMIN.emailid, action: "kyc.verify", target: "Harjeet Singh & Sons", createdAt: daysAgo(30) },
    { admin: ADMIN.emailid, action: "settings.update", target: "platformFeePercent", createdAt: daysAgo(12) },
    { admin: ADMIN.emailid, action: "user.block", target: `manav${D}`, note: "Repeated fake booking requests", createdAt: daysAgo(3) },
  ]);

  console.log(`✓ Seeded ${tailors.length + 1} tailors, ${customers.length} customers, ${n + 2} bookings`);
  console.log("\nDemo logins (password for all demo users: " + PASS + ")");
  console.log("  Customer : ananya" + D);
  console.log("  Tailor   : razia" + D);
  console.log("  Admin    : " + ADMIN.emailid + " / " + ADMIN.pwd);
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e); process.exit(1); });
