const { getDb } = require("../config/mongo");

const NotificationModel = {
  async logSent(event) {
    const db = getDb();
    return db.collection("notifications").insertOne({
      orderId: event.orderId,
      customerName: event.customerName,
      total: event.total,
      status: "SENT",
      attempts: event.attempts || 1,
      sentAt: new Date(),
      raw: event,
    });
  },

  async logFailed(event, reason) {
    const db = getDb();
    return db.collection("dead_letter").insertOne({
      orderId: event.orderId,
      customerName: event.customerName,
      status: "FAILED",
      reason,
      attempts: event.attempts || 0,
      failedAt: new Date(),
      raw: event,
    });
  },

  async findAll() {
    const db = getDb();
    return db.collection("notifications").find().sort({ sentAt: -1 }).toArray();
  },

  async findDeadLetters() {
    const db = getDb();
    return db.collection("dead_letter").find().sort({ failedAt: -1 }).toArray();
  },
};

module.exports = NotificationModel;
