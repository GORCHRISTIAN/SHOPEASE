const axios = require("axios");
const OrderModel = require("../models/orderModel");
const { publishEvent } = require("../config/rabbitmq");
require("dotenv").config();

const OrderController = {
  // GET /api/orders  (public)
  async getAll(req, res) {
    try {
      const orders = await OrderModel.findAll();
      res.status(200).json({ data: orders });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // GET /api/orders/:id  (public)
  async getOne(req, res) {
    try {
      const order = await OrderModel.findById(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "Not Found", message: `Order ${req.params.id} does not exist` });
      }
      res.status(200).json({ data: order });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // POST /api/orders  (protected)
  // The end-to-end cross-service workflow:
  //   1. validate input
  //   2. call Inventory Service synchronously to reserve stock (Point-to-Point)
  //   3. save the order to Order DB
  //   4. publish "OrderPlaced" to RabbitMQ (Publish-Subscribe, async, non-blocking)
  //   5. respond to the client — does NOT wait for the notification to be sent
  async create(req, res) {
    try {
      const { customer_name, items } = req.body;

      if (!customer_name || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
          error: "Bad Request",
          message: "customer_name and a non-empty items array are required",
        });
      }
      for (const item of items) {
        if (!item.product_id || !Number.isInteger(item.quantity) || item.quantity <= 0) {
          return res.status(400).json({
            error: "Bad Request",
            message: "each item requires product_id and a positive integer quantity",
          });
        }
      }

      // --- Step 2: synchronous call to Inventory Service (Point-to-Point) ---
      // Forward the caller's own token — Inventory Service verifies it the
      // same way Order Service did, using the same JWT secret.
      const authHeader = req.headers["authorization"];
      let total = 0;

      for (const item of items) {
        try {
          const productRes = await axios.get(
            `${process.env.INVENTORY_SERVICE_URL}/api/products/${item.product_id}`
          );
          const product = productRes.data.data;
          total += product.price * item.quantity;

          await axios.put(
            `${process.env.INVENTORY_SERVICE_URL}/api/products/${item.product_id}/reserve`,
            { quantity: item.quantity },
            { headers: { Authorization: authHeader } }
          );
        } catch (err) {
          if (err.response) {
            // Simulated downstream-failure scenario: Inventory Service rejected the request
            // (e.g. 409 insufficient stock, or 404 unknown product).
            return res.status(err.response.status).json({
              error: "Downstream Service Error",
              message: `Inventory Service rejected product ${item.product_id}: ${err.response.data?.message || err.message}`,
            });
          }
          // Inventory Service unreachable entirely (circuit-breaker / fallback territory)
          return res.status(503).json({
            error: "Service Unavailable",
            message: "Inventory Service is unreachable. Please try again shortly.",
          });
        }
      }

      // --- Step 3: persist order ---
      const order = await OrderModel.create({ customer_name, items, total });

      // --- Step 4: publish async event (non-blocking, fire-and-forget) ---
      const published = publishEvent(process.env.RABBITMQ_ROUTING_KEY, {
        event: "OrderPlaced",
        orderId: order.id,
        customerName: order.customer_name,
        items: order.items,
        total: order.total,
        timestamp: new Date().toISOString(),
      });
      if (!published) {
        console.error(`Order ${order.id} saved, but OrderPlaced event failed to publish.`);
      }

      // --- Step 5: respond immediately ---
      res.status(201).json({ data: order });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // PUT /api/orders/:id/status  (protected)
  async updateStatus(req, res) {
    try {
      const { status } = req.body;
      const validStatuses = ["PLACED", "CONFIRMED", "SHIPPED", "CANCELLED"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          error: "Bad Request",
          message: `status must be one of: ${validStatuses.join(", ")}`,
        });
      }

      const existing = await OrderModel.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Not Found", message: `Order ${req.params.id} does not exist` });
      }

      const updated = await OrderModel.updateStatus(req.params.id, status);
      res.status(200).json({ data: updated });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // DELETE /api/orders/:id  (protected)
  async remove(req, res) {
    try {
      const deleted = await OrderModel.remove(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Not Found", message: `Order ${req.params.id} does not exist` });
      }
      res.status(200).json({ data: { message: "Order deleted successfully" } });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },
};

module.exports = OrderController;
