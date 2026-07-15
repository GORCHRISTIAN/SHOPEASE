const ProductModel = require("../models/productModel");

const ProductController = {
  // GET /api/products  (public)
  async getAll(req, res) {
    try {
      const products = await ProductModel.findAll();
      res.status(200).json({ data: products });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // GET /api/products/:id  (public)
  async getOne(req, res) {
    try {
      const product = await ProductModel.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "Not Found", message: `Product ${req.params.id} does not exist` });
      }
      res.status(200).json({ data: product });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // POST /api/products  (protected)
  async create(req, res) {
    try {
      const { name, price, stock_quantity } = req.body;

      if (!name || price === undefined || stock_quantity === undefined) {
        return res.status(400).json({
          error: "Bad Request",
          message: "name, price, and stock_quantity are required",
        });
      }
      if (typeof price !== "number" || price < 0) {
        return res.status(400).json({ error: "Bad Request", message: "price must be a non-negative number" });
      }
      if (!Number.isInteger(stock_quantity) || stock_quantity < 0) {
        return res.status(400).json({ error: "Bad Request", message: "stock_quantity must be a non-negative integer" });
      }

      const product = await ProductModel.create({ name, price, stock_quantity });
      res.status(201).json({ data: product });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // PUT /api/products/:id  (protected)
  async update(req, res) {
    try {
      const existing = await ProductModel.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ error: "Not Found", message: `Product ${req.params.id} does not exist` });
      }

      const { name, price, stock_quantity } = req.body;
      if (!name || price === undefined || stock_quantity === undefined) {
        return res.status(400).json({
          error: "Bad Request",
          message: "name, price, and stock_quantity are required",
        });
      }

      const updated = await ProductModel.update(req.params.id, { name, price, stock_quantity });
      res.status(200).json({ data: updated });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // DELETE /api/products/:id  (protected)
  async remove(req, res) {
    try {
      const deleted = await ProductModel.remove(req.params.id);
      if (!deleted) {
        return res.status(404).json({ error: "Not Found", message: `Product ${req.params.id} does not exist` });
      }
      res.status(200).json({ data: { message: "Product deleted successfully" } });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },

  // PUT /api/products/:id/reserve  (protected — called by Order Service)
  // This is the Point-to-Point integration endpoint.
  async reserveStock(req, res) {
    try {
      const { quantity } = req.body;
      if (!Number.isInteger(quantity) || quantity <= 0) {
        return res.status(400).json({ error: "Bad Request", message: "quantity must be a positive integer" });
      }

      const product = await ProductModel.findById(req.params.id);
      if (!product) {
        return res.status(404).json({ error: "Not Found", message: `Product ${req.params.id} does not exist` });
      }

      const reserved = await ProductModel.reserveStock(req.params.id, quantity);
      if (!reserved) {
        // Simulated downstream-failure scenario: insufficient stock
        return res.status(409).json({
          error: "Conflict",
          message: `Insufficient stock for product ${req.params.id}. Available: ${product.stock_quantity}, requested: ${quantity}`,
        });
      }

      const updated = await ProductModel.findById(req.params.id);
      res.status(200).json({ data: updated, message: "Stock reserved" });
    } catch (err) {
      res.status(500).json({ error: "Server Error", message: err.message });
    }
  },
};

module.exports = ProductController;
