const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { cloudinary, isConfigured } = require("../config/cloudinary");

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"];

/**
 * Upload a file from express-fileupload. Uses Cloudinary when configured,
 * otherwise stores it in ./uploads and returns a relative URL (local dev / demo).
 */
async function uploadFile(file, folder) {
  if (!file) return null;
  if (!ALLOWED.includes(file.mimetype)) throw Object.assign(new Error("Only images or PDFs are allowed"), { code: 400 });

  if (isConfigured) {
    const r = await cloudinary.uploader.upload(file.tempFilePath, { resource_type: "auto", folder: `atelier/${folder}` });
    return r.secure_url;
  }

  const ext = path.extname(file.name || "").toLowerCase() || ".jpg";
  const name = `${folder}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  const dest = path.join(__dirname, "..", "uploads", name);
  await file.mv(dest);
  return `/uploads/${name}`;
}

module.exports = { uploadFile };
