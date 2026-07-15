const jwt = require("jsonwebtoken");
require("dotenv").config();

// Protects state-changing endpoints (POST/PUT/DELETE).
// Client must send: Authorization: Bearer <token>
function requireAuth(req, res, next) {
  const header = req.headers["authorization"];

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      error: "Unauthorized",
      message: "Missing or malformed Authorization header. Expected: Bearer <token>",
    });
  }

  const token = header.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { username, role, iat, exp }
    next();
  } catch (err) {
    return res.status(403).json({
      error: "Forbidden",
      message: "Invalid or expired token",
    });
  }
}

module.exports = { requireAuth };
