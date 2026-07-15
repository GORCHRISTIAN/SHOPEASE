-- Run this in MySQL to set up the Inventory Service database.
-- Example: mysql -u root -p < seed.sql

CREATE DATABASE IF NOT EXISTS shopease_inventory;
USE shopease_inventory;

CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  stock_quantity INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO products (name, price, stock_quantity) VALUES
  ('Wireless Mouse', 349.00, 50),
  ('Mechanical Keyboard', 1899.00, 30),
  ('USB-C Hub', 799.00, 25),
  ('27-inch Monitor', 8999.00, 10),
  ('Laptop Stand', 549.00, 40);
