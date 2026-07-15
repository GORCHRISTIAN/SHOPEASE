const express = require("express");
const router = express.Router();
const OrderController = require("../controllers/orderController");
const { requireAuth } = require("../middleware/auth");

// Public reads
router.get("/", OrderController.getAll);
router.get("/:id", OrderController.getOne);

// Protected (state-changing)
router.post("/", requireAuth, OrderController.create);
router.put("/:id/status", requireAuth, OrderController.updateStatus);
router.delete("/:id", requireAuth, OrderController.remove);

module.exports = router;
