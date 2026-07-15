const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");
require("dotenv").config();

const AuthController = {
  // POST /api/auth/login  (public)
  // This is the single login endpoint for the whole ShopEase system.
  // The token issued here is what the client attaches to every
  // protected call across Order, Inventory, and (indirectly) Notification.
  async login(req, res) {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: "Bad Request", message: "username and password are required" });
      }

      const user = await UserModel.findByUsername(username);
      if (!user) {
        return res.status(401).json({ error: "Unauthorized", message: "Invalid username or password" });
      }

      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: "Unauthorized", message: "Invalid username or password" });
      }

      const token = jwt.sign(
        { username: user.username, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "2h" }
      );

      res.status(200).json({ data: { token, expires_in: "2h" } });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },
};

module.exports = AuthController;
