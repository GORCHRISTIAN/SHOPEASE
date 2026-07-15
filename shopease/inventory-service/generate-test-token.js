// Quick helper to generate a JWT for testing protected endpoints in Postman.
// Run: node generate-test-token.js
// Copy the printed token into Postman's Authorization tab (Bearer Token).
//
// NOTE: In the real system, this logic lives in the Order Service's
// POST /auth/login endpoint (see Phase 5). This script just lets you
// test Inventory Service's protected routes independently, right now.

require("dotenv").config();
const jwt = require("jsonwebtoken");

const token = jwt.sign(
  { username: "test_admin", role: "admin" },
  process.env.JWT_SECRET,
  { expiresIn: "2h" }
);

console.log("\nTest JWT (valid 2 hours):\n");
console.log(token);
console.log("\nUse as header: Authorization: Bearer <token above>\n");
