const amqp = require("amqplib");
const NotificationModel = require("../models/notificationModel");
require("dotenv").config();

const MAX_ATTEMPTS = parseInt(process.env.MAX_RETRY_ATTEMPTS || "3", 10);

// Simulates sending an SMS/email. Fails ~30% of the time on purpose so the
// retry / dead-letter path is actually exercisable during the live demo.
function simulateSend() {
  return Math.random() > 0.3;
}

async function startConsumer() {
  const connection = await amqp.connect(process.env.RABBITMQ_URL);
  const channel = await connection.createChannel();

  await channel.assertExchange(process.env.RABBITMQ_EXCHANGE, "fanout", { durable: true });
  await channel.assertQueue(process.env.RABBITMQ_QUEUE, { durable: true });
  await channel.bindQueue(process.env.RABBITMQ_QUEUE, process.env.RABBITMQ_EXCHANGE, process.env.RABBITMQ_ROUTING_KEY);

  console.log("Notification Service listening on queue:", process.env.RABBITMQ_QUEUE);

  channel.consume(process.env.RABBITMQ_QUEUE, async (msg) => {
    if (!msg) return;

    const event = JSON.parse(msg.content.toString());
    const attempts = (msg.properties.headers && msg.properties.headers["x-retry-count"]) || 0;
    event.attempts = attempts + 1;

    console.log(`Received OrderPlaced for order ${event.orderId} (attempt ${event.attempts})`);

    const success = simulateSend();

    if (success) {
      await NotificationModel.logSent(event);
      console.log(`Notification sent for order ${event.orderId}`);
      channel.ack(msg);
      return;
    }

    // Failure path
    if (event.attempts < MAX_ATTEMPTS) {
      console.warn(`Send failed for order ${event.orderId}, retrying (${event.attempts}/${MAX_ATTEMPTS})`);
      // Republish with an incremented retry counter, then ack the original
      // so it isn't processed twice.
      channel.publish(
        process.env.RABBITMQ_EXCHANGE,
        process.env.RABBITMQ_ROUTING_KEY,
        msg.content,
        { persistent: true, headers: { "x-retry-count": event.attempts } }
      );
      channel.ack(msg);
    } else {
      console.error(`Send failed for order ${event.orderId} after ${event.attempts} attempts — moving to dead letter`);
      await NotificationModel.logFailed(event, `Simulated send failure after ${event.attempts} attempts`);
      channel.ack(msg);
    }
  });
}

module.exports = { startConsumer };
