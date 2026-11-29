// Wrap async route handlers so thrown errors reach the error middleware (Express 4).
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

class HttpError extends Error {
  constructor(code, msg) {
    super(msg);
    this.code = code;
  }
}

function errorHandler(err, _req, res, _next) {
  if (err.code === 11000) {
    return res.status(409).json({ status: false, msg: "That record already exists" });
  }
  if (err.name === "ValidationError") {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ status: false, msg: first ? first.message : "Invalid data" });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ status: false, msg: "Invalid id" });
  }
  const code = Number.isInteger(err.code) && err.code >= 400 && err.code < 600 ? err.code : 500;
  if (code === 500) console.error(err);
  res.status(code).json({ status: false, msg: code === 500 ? "Something went wrong on our side" : err.message });
}

module.exports = { asyncHandler, HttpError, errorHandler };
