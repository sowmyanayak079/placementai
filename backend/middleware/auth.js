// backend/middleware/auth.js
const jwt = require("jsonwebtoken");

module.exports = function verifyToken(req, res, next) {
  const header = req.headers["authorization"];
  if (!header)
    return res.status(401).json({ message: "No token provided. Please login." });

  const token = header.startsWith("Bearer ") ? header.slice(7) : header;

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret");
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token. Please login again." });
  }
};