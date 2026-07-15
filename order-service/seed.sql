-- Run this in MySQL to set up the Order Service database.
-- Example: mysql -u root -p < seed.sql

CREATE DATABASE IF NOT EXISTS shopease_orders;
USE shopease_orders;

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_name VARCHAR(150) NOT NULL,
  items JSON NOT NULL,
  total DECIMAL(10, 2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'PLACED',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'customer'
);

-- Test login: username = admin, password = admin123
-- (hash below was generated with bcryptjs, 10 salt rounds)
INSERT INTO users (username, password_hash, role) VALUES
  ('admin', '$2a$10$LXs79RZYv7X7CpWvqdDOpOjNOi9MK5.HfWL/tR5W5c1o8KduweUNq', 'admin');
