const express = require("express");
const router = express.Router();
const NotificationModel = require("../models/notificationModel");

// GET /api/notifications  (public) — lets you show the panel the consumer worked
router.get("/", async (req, res) => {
  try {
    const notifications = await NotificationModel.findAll();
    res.status(200).json({ data: notifications });
  } catch (err) {
    res.status(500).json({ error: "Server Error", message: err.message });
  }
});

// GET /api/notifications/dead-letter  (public) — shows failed-after-retries events
router.get("/dead-letter", async (req, res) => {
  try {
    const failed = await NotificationModel.findDeadLetters();
    res.status(200).json({ data: failed });
  } catch (err) {
    res.status(500).json({ error: "Server Error", message: err.message });
  }
});

module.exports = router;
