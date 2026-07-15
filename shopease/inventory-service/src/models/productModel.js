const pool = require("../config/db");

const ProductModel = {
  async findAll() {
    const [rows] = await pool.query(
      "SELECT id, name, price, stock_quantity, created_at FROM products ORDER BY id"
    );
    return rows;
  },

  async findById(id) {
    const [rows] = await pool.query(
      "SELECT id, name, price, stock_quantity, created_at FROM products WHERE id = ?",
      [id]
    );
    return rows[0];
  },

  async create({ name, price, stock_quantity }) {
    const [result] = await pool.query(
      "INSERT INTO products (name, price, stock_quantity) VALUES (?, ?, ?)",
      [name, price, stock_quantity]
    );
    return this.findById(result.insertId);
  },

  async update(id, { name, price, stock_quantity }) {
    await pool.query(
      "UPDATE products SET name = ?, price = ?, stock_quantity = ? WHERE id = ?",
      [name, price, stock_quantity, id]
    );
    return this.findById(id);
  },

  async remove(id) {
    const [result] = await pool.query("DELETE FROM products WHERE id = ?", [id]);
    return result.affectedRows > 0;
  },

  // Atomic stock reservation: only decrements if enough stock is available,
  // so two concurrent orders can't oversell the same item.
  async reserveStock(id, quantity) {
    const [result] = await pool.query(
      "UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ? AND stock_quantity >= ?",
      [quantity, id, quantity]
    );
    return result.affectedRows > 0; // false = insufficient stock or product not found
  },
};

module.exports = ProductModel;
