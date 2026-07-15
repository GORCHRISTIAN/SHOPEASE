const { MongoClient } = require("mongodb");
require("dotenv").config();

let db = null;

async function connectMongo() {
  const client = new MongoClient(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  db = client.db(process.env.MONGO_DB_NAME);
  console.log("Connected to MongoDB:", process.env.MONGO_DB_NAME);
  return db;
}

function getDb() {
  if (!db) throw new Error("MongoDB not connected yet");
  return db;
}

module.exports = { connectMongo, getDb };
