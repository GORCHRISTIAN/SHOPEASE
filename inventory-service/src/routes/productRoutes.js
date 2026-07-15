const express = require("express");
const router = express.Router();
const ProductController = require("../controllers/productController");
const { requireAuth } = require("../middleware/auth");

// Public (unsecured) reads — for comparison against protected writes
router.get("/", ProductController.getAll);
router.get("/:id", ProductController.getOne);

// Protected (state-changing)
router.post("/", requireAuth, ProductController.create);
router.put("/:id", requireAuth, ProductController.update);
router.delete("/:id", requireAuth, ProductController.remove);

// Protected — internal endpoint used by Order Service (Point-to-Point pattern)
router.put("/:id/reserve", requireAuth, ProductController.reserveStock);

module.exports = router;
