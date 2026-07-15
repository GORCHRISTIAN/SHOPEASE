const pool = require("../config/db");

const OrderModel = {
  async findAll() {
    const [rows] = await pool.query("SELECT * FROM orders ORDER BY id DESC");
    return rows.map(parseItems);
  },

  async findById(id) {
    const [rows] = await pool.query("SELECT * FROM orders WHERE id = ?", [id]);
    return rows[0] ? parseItems(rows[0]) : null;
  },

  async create({ customer_name, items, total }) {
    const [result] = await pool.query(
      "INSERT INTO orders (customer_name, items, total, status) VALUES (?, ?, ?, 'PLACED')",
      [customer_name, JSON.stringify(items), total]
    );
    return this.findById(result.insertId);
  },

  async updateStatus(id, status) {
    await pool.query("UPDATE orders SET status = ? WHERE id = ?", [status, id]);
    return this.findById(id);
  },

  async remove(id) {
    const [result] = await pool.query("DELETE FROM orders WHERE id = ?", [id]);
    return result.affectedRows > 0;
  },
};

function parseItems(row) {
  return { ...row, items: typeof row.items === "string" ? JSON.parse(row.items) : row.items };
}

module.exports = OrderModel;
