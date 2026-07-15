const express = require("express");
const cors = require("cors");
require("dotenv").config();

const orderRoutes = require("./src/routes/orderRoutes");
const authRoutes = require("./src/routes/authRoutes");
const { connectRabbitMQ } = require("./src/config/rabbitmq");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "Order Service is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Not Found", message: `Route ${req.method} ${req.originalUrl} does not exist` });
});

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Server Error", message: "Something went wrong" });
});

const PORT = process.env.PORT || 4000;

// Connect to RabbitMQ once at startup, then start accepting HTTP requests.
connectRabbitMQ().finally(() => {
  app.listen(PORT, () => {
    console.log(`Order Service listening on port ${PORT}`);
  });
});
