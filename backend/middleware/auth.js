const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Verifies the JWT *and* re-checks the account on every request, so an admin block
 * takes effect immediately — even for sessions that are already signed in.
 */
async function requireAuth(req, res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ status: false, msg: "Please sign in to continue" });
  }
  let payload;
  try {
    payload = jwt.verify(token, process.env.SEC_KEY);
  } catch {
    return res.status(401).json({ status: false, msg: "Session expired — please sign in again" });
  }
  try {
    const user = await User.findById(payload.id).select("status utype emailid blockedReason");
    if (!user) return res.status(401).json({ status: false, msg: "Account not found" });
    if (!user.status) {
      return res.status(403).json({
        status: false, blocked: true,
        msg: `Your account has been blocked${user.blockedReason ? `: ${user.blockedReason}` : ""}. Contact support.`,
      });
    }
    req.user = { id: String(user._id), emailid: user.emailid, utype: user.utype };
    next();
  } catch (e) {
    next(e);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.utype)) {
      return res.status(403).json({ status: false, msg: "You don't have access to this action" });
    }
    next();
  };
}

// Attaches req.user if a valid token is present, never blocks.
function optionalAuth(req, _res, next) {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme === "Bearer" && token) {
    try { req.user = jwt.verify(token, process.env.SEC_KEY); } catch { /* ignore */ }
  }
  next();
}

module.exports = { requireAuth, requireRole, optionalAuth };
