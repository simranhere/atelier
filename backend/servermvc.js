/**
 * The Atelier — API server
 * Works both as a long-running Node server (npm start) and as a Vercel serverless function.
 */
const path = require("path");
if (process.env.NODE_ENV !== "production") require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fileUpload = require("express-fileupload");
const { connectToMongoDB } = require("./config/db");
const { errorHandler } = require("./middleware/errors");
const routes = require("./routes");

if (!process.env.SEC_KEY) {
  console.warn("⚠  SEC_KEY is not set — using an insecure development key");
  process.env.SEC_KEY = "dev-only-insecure-key";
}

const app = express();

const origins = (process.env.CLIENT_ORIGINS || "http://localhost:5173")
  .split(",").map((s) => s.trim()).filter(Boolean);

app.use(cors({
  origin: (origin, cb) => cb(null, !origin || origins.includes(origin) || origins.includes("*")),
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(fileUpload({ useTempFiles: true, tempFileDir: "/tmp/", limits: { fileSize: 8 * 1024 * 1024 }, abortOnLimit: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads"), { maxAge: "7d" }));

app.get("/", (_req, res) => res.json({ status: true, name: "The Atelier API", version: "2.0.0" }));
app.get("/health", (_req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

// Ensure DB is connected before any API handler runs (important for serverless cold starts).
app.use(async (_req, res, next) => {
  try { await connectToMongoDB(); next(); }
  catch (e) { console.error(e.message); res.status(503).json({ status: false, msg: "Database unavailable, try again shortly" }); }
});


app.use(routes);

app.use((req, res) => res.status(404).json({ status: false, msg: `No route for ${req.method} ${req.path}` }));
app.use(errorHandler);

if (require.main === module) {
  const port = process.env.PORT || 5000;
  app.listen(port, () => console.log(`✂  The Atelier API listening on http://localhost:${port}`));
}

module.exports = app;
