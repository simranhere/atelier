const mongoose = require("mongoose");

// Cached connection so serverless (Vercel) cold starts don't open a new pool per request.
let cached = global.__atelierMongo || { conn: null, promise: null };
global.__atelierMongo = cached;

/** Creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD if that account doesn't exist yet. */
async function ensureAdmin() {
  const email = String(process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const pwd = process.env.ADMIN_PASSWORD;
  if (!email || !pwd) return;
  try {
    const User = require("../models/User");
    const bcrypt = require("bcryptjs");
    if (!(await User.findOne({ emailid: email }))) {
      await User.create({ emailid: email, pwd: await bcrypt.hash(pwd, 10), utype: "Admin", name: "Atelier Admin" });
      console.log(`✓ Admin account created for ${email}`);
    }
  } catch (e) {
    console.warn("Could not create admin account:", e.message);
  }
}

async function connectToMongoDB() {
  if (cached.conn) return cached.conn;
  if (!process.env.MONGODB_URL) throw new Error("MONGODB_URL is not set");
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGODB_URL, { serverSelectionTimeoutMS: 10000 })
      .then(async (m) => {
        console.log("✓ Connected to MongoDB");
        await ensureAdmin();
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}

module.exports = { connectToMongoDB };
