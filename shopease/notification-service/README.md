# ShopEase — Notification Service

Consumes `OrderPlaced` events published by Order Service via RabbitMQ
(Publish-Subscribe pattern) and simulates sending an order-confirmation
notification. This service has no idea Order Service exists — it only knows
about the exchange/queue, which is the point of decoupling.

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Create `.env` from the example:
   ```
   cp .env.example .env
   ```

3. Make sure MongoDB and RabbitMQ are running (see root README for Docker
   instructions).

4. Run the service:
   ```
   npm start
   ```
   Runs on `http://localhost:4002`. It will connect to RabbitMQ and start
   consuming from `notification_queue` immediately — no HTTP call needed to
   trigger it, it reacts to events.

## How it works

- `simulateSend()` fails ~30% of the time on purpose, so the retry path is
  actually visible during your live demo (this is the "simulated
  downstream-failure scenario" the rubric asks for).
- On failure, the message is **republished with an incremented retry
  counter** (up to `MAX_RETRY_ATTEMPTS`, default 3) instead of just being
  requeued blindly — so you get a bounded number of retries, not an infinite
  loop.
- After the max attempts, the event is logged to the `dead_letter` collection
  in MongoDB instead of being retried forever. This is your Dead Letter Queue
  behavior from the architecture diagram, implemented at the application
  level rather than via RabbitMQ's native DLX (documented as a design choice
  — see Technical Documentation known limitations).

## Endpoints (for demo/verification, not part of the core order flow)

| Method | Endpoint                          | Auth   | Description |
|--------|-------------------------------------|--------|--------------|
| GET    | /api/notifications                    | Public | List all successfully sent notifications |
| GET    | /api/notifications/dead-letter        | Public | List events that failed after max retries |

## To watch it work live

1. Start Order, Inventory, and Notification services + RabbitMQ + DBs.
2. Place an order via Order Service.
3. Watch this service's console: you'll see `Received OrderPlaced...`, then
   either `Notification sent` or a retry warning, all within a second or two
   — while the client already got its `201 Created` response.
4. Check `GET /api/notifications` to see the logged result.
