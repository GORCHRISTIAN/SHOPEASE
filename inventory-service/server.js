const express = require("express");
const cors = require("cors");
require("dotenv").config();

const productRoutes = require("./src/routes/productRoutes");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.status(200).json({ status: "Inventory Service is running" });
});

app.use("/api/products", productRoutes);

// 404 for anything unmatched
app.use((req, res) => {
  res.status(404).json({ error: "Not Found", message: `Route ${req.method} ${req.originalUrl} does not exist` });
});

// Global error handler (catches anything thrown outside try/catch)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: "Server Error", message: "Something went wrong" });
});

const PORT = process.env.PORT || 4001;
app.listen(PORT, () => {
  console.log(`Inventory Service listening on port ${PORT}`);
});
