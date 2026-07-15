const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { connectMongo } = require("./src/config/mongo");
const { startConsumer } = require("./src/consumers/orderPlacedConsumer");
const notificationRoutes = require("./src/routes/notificationRoutes");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "Notification Service is running" });
});

app.use("/api/notifications", notificationRoutes);

app.use((req, res) => {
  res.status(404).json({ error: "Not Found", message: `Route ${req.method} ${req.originalUrl} does not exist` });
});

const PORT = process.env.PORT || 4002;

async function start() {
  try {
    await connectMongo();
  } catch (err) {
    console.error("Failed to connect to MongoDB:", err.message);
    console.error("Notification logging will not work until MongoDB is reachable.");
  }

  try {
    await startConsumer();
  } catch (err) {
    console.error("Failed to start RabbitMQ consumer:", err.message);
    console.error("Notification Service will still serve HTTP routes, but won't receive events.");
  }

  app.listen(PORT, () => {
    console.log(`Notification Service listening on port ${PORT}`);
  });
}

start();
