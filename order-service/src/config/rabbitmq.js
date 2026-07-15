const amqp = require("amqplib");
require("dotenv").config();

let channel = null;

// Connects once at startup and reuses the channel for every publish.
// This is the producer side of the Publish-Subscribe pattern: Order
// Service does not know or care who (if anyone) is subscribed.
async function connectRabbitMQ() {
  try {
    const connection = await amqp.connect(process.env.RABBITMQ_URL);
    channel = await connection.createChannel();
    await channel.assertExchange(process.env.RABBITMQ_EXCHANGE, "fanout", { durable: true });
    console.log("Connected to RabbitMQ, exchange ready:", process.env.RABBITMQ_EXCHANGE);
  } catch (err) {
    console.error("Failed to connect to RabbitMQ:", err.message);
    channel = null;
  }
}

// Publishes an event without blocking the caller's response.
// Returns true/false so the controller can log whether it actually went out,
// but a failure here should NOT fail the order — this is the whole point
// of decoupling notification from checkout (fire-and-forget).
function publishEvent(routingKey, payload) {
  if (!channel) {
    console.error("RabbitMQ channel not available — event not published:", routingKey);
    return false;
  }
  try {
    channel.publish(
      process.env.RABBITMQ_EXCHANGE,
      routingKey,
      Buffer.from(JSON.stringify(payload)),
      { persistent: true, contentType: "application/json" }
    );
    return true;
  } catch (err) {
    console.error("Failed to publish event:", err.message);
    return false;
  }
}

module.exports = { connectRabbitMQ, publishEvent };
