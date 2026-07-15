# ShopEase — Order Fulfillment System

Final Integration Project — System Integration and Architecture (PC 24), Section BSITFS-D.

A microservices e-commerce system: **Order Service**, **Inventory Service**, and
**Notification Service**, communicating through synchronous REST (Point-to-Point)
and asynchronous messaging via RabbitMQ (Publish-Subscribe).

See `Architecture Package` (Deliverable B) for the diagrams. This README covers
how to actually run the system.

## System overview

```
Client (Postman)
   |
   v
Order Service (:4000) ---- sync REST ----> Inventory Service (:4001)
   |     |                                        |
   |     +--- MySQL: shopease_orders               +--- MySQL: shopease_inventory
   |
   +--- publish "OrderPlaced" (async) ---> RabbitMQ ---> Notification Service (:4002)
                                                              |
                                                              +--- MongoDB: shopease_notifications
```

## Prerequisites

- Node.js 18+
- Docker (recommended — see below) OR local installs of MySQL 8, MongoDB, RabbitMQ

## 1. Start infrastructure

**Option A — Docker (recommended, one command):**
```
docker compose up -d
```
This starts MySQL (auto-seeded with both databases from `init-db/`), MongoDB,
and RabbitMQ (management UI at http://localhost:15672, guest/guest).

**Option B — Local installs:**
Install MySQL, MongoDB, and RabbitMQ yourself, then run each service's
`seed.sql` manually (see each service's README).

## 2. Configure and run each service

Open **three terminals**, one per service:

```
# Terminal 1
cd inventory-service
npm install
cp .env.example .env
npm start

# Terminal 2
cd order-service
npm install
cp .env.example .env
npm start

# Terminal 3
cd notification-service
npm install
cp .env.example .env
npm start
```

**Important:** `JWT_SECRET` in `order-service/.env` and `inventory-service/.env`
must be identical — Order Service issues the token, Inventory Service verifies it.

If you used Docker Compose, the default `.env.example` values (localhost ports
3306/27017/5672) already match — no changes needed. If running services on
different machines for the demo, update `DB_HOST` / `INVENTORY_SERVICE_URL` /
`RABBITMQ_URL` / `MONGO_URI` accordingly.

## 3. Try the end-to-end flow

```bash
# 1. Log in (Order Service seeds a test user: admin / admin123)
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
# copy the "token" from the response

# 2. Browse products (public, no token needed)
curl http://localhost:4001/api/products

# 3. Place an order (protected — use the token from step 1)
curl -X POST http://localhost:4000/api/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"customer_name":"Juan Dela Cruz","items":[{"product_id":1,"quantity":2}]}'

# 4. Check the notification landed (may take a second, and may retry — watch
#    the Notification Service terminal)
curl http://localhost:4002/api/notifications
```

You should see, in order: the Order Service terminal logs the request, calls
Inventory Service, saves the order, and responds `201` immediately — then
separately, the Notification Service terminal logs receiving the event and
either sending or retrying.

## Demonstrating the required scenarios

- **Cross-service workflow:** the `/api/orders` POST above.
- **Async queue with visible producer/consumer:** watch both the Order Service
  and Notification Service terminals during step 3–4 above.
- **Secured vs. unsecured:** try step 3 without the `Authorization` header —
  expect `401`. Compare to step 2, which needs no token.
- **Data synchronization / conflict handling:** two near-simultaneous orders
  for the same product with insufficient combined stock — the second reserve
  call returns `409 Conflict` (see `inventory-service` README).
- **Simulated downstream failure:** Notification Service's `simulateSend()`
  fails ~30% of the time on purpose, exercising the retry → dead-letter path.

## Repository structure

```
shopease/
├── docker-compose.yml       # MySQL + MongoDB + RabbitMQ
├── init-db/                 # auto-seed scripts for MySQL (Docker only)
├── inventory-service/
├── order-service/
└── notification-service/
```

## Team

See `Project Proposal Form` (Deliverable A) for team roles, and
`Member Contribution Matrix` (Deliverable D) for individual contributions.
