const nodemailer = require("nodemailer");

let transporter = null;
if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS },
  });
}

const shell = (title, body) => `
  <div style="font-family:Georgia,serif;background:#F5EDD8;padding:32px">
    <div style="max-width:520px;margin:auto;background:#FFFCF5;border:1px solid #E2CF9F;border-radius:16px;padding:32px">
      <p style="letter-spacing:4px;color:#A8843C;font-size:11px;margin:0">THE ATELIER</p>
      <h2 style="color:#2A1F0E;margin:8px 0 16px">${title}</h2>
      <div style="color:#4A3B2A;line-height:1.6">${body}</div>
    </div>
  </div>`;

/** Fire-and-forget: email failures must never break the main request. */
function sendEmail(to, subject, title, body) {
  if (!transporter) return Promise.resolve(false);
  return transporter
    .sendMail({ from: `"The Atelier" <${process.env.EMAIL_USER}>`, to, subject, html: shell(title, body) })
    .then(() => true)
    .catch((e) => {
      console.warn("Email not sent:", e.message);
      return false;
    });
}

module.exports = sendEmail;
