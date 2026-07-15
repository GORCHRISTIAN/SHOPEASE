# ShopEase — Order Service

Handles checkout: validates the order, calls Inventory Service synchronously to
reserve stock (Point-to-Point), saves the order, then publishes an `OrderPlaced`
event to RabbitMQ (Publish-Subscribe) without waiting for it to be consumed.

Also owns the single login endpoint (`/api/auth/login`) used by the whole
ShopEase system — Inventory Service and Notification Service trust tokens
issued here because they share the same `JWT_SECRET`.

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Create `.env` from the example and fill in your values:
   ```
   cp .env.example .env
   ```
   `JWT_SECRET` **must match** Inventory Service's `.env`.

3. Create the database and seed data (includes a test login: `admin` / `admin123`):
   ```
   mysql -u root -p < seed.sql
   ```

4. Make sure RabbitMQ is running (see root README for Docker instructions),
   and Inventory Service is running on the URL set in `INVENTORY_SERVICE_URL`.

5. Run the service:
   ```
   npm start
   ```
   Runs on `http://localhost:4000` by default.

## Endpoints

| Method | Endpoint              | Auth   | Description |
|--------|------------------------|--------|--------------|
| POST   | /api/auth/login          | Public | Returns a JWT for `username`/`password` |
| GET    | /api/orders               | Public | List all orders |
| GET    | /api/orders/:id           | Public | Get one order |
| POST   | /api/orders                | JWT | Place an order (cross-service workflow) |
| PUT    | /api/orders/:id/status     | JWT | Update order status |
| DELETE | /api/orders/:id            | JWT | Cancel/delete an order |

## Sample requests

**POST /api/auth/login**
```json
{ "username": "admin", "password": "admin123" }
```

**POST /api/orders** (Authorization: Bearer <token>)
```json
{
  "customer_name": "Juan Dela Cruz",
  "items": [
    { "product_id": 1, "quantity": 2 },
    { "product_id": 3, "quantity": 1 }
  ]
}
```

## What happens on POST /api/orders (the end-to-end workflow)

1. Validates `customer_name` and `items`.
2. For each item, calls Inventory Service's `GET /api/products/:id` (price) then
   `PUT /api/products/:id/reserve` (decrement stock), forwarding the caller's
   own JWT — this is the **Point-to-Point, synchronous** call.
3. If Inventory Service rejects any item (e.g. insufficient stock → 409, unknown
   product → 404) or is unreachable (→ 503), the order is **not** saved and
   that status is returned to the client immediately.
4. Saves the order to `orders` in MySQL.
5. Publishes an `OrderPlaced` event to the `shopease_events` RabbitMQ exchange —
   this is **fire-and-forget**; a publish failure is logged but does not fail
   the order, since notification delivery is intentionally decoupled from checkout.
6. Returns `201 Created` immediately, without waiting for Notification Service.

## Known limitation

If reserving stock for item 2 of a multi-item order fails after item 1 already
succeeded, item 1's reservation is not automatically rolled back (no distributed
transaction/saga implemented). This is documented as a known limitation in the
Technical Documentation (Deliverable D) — a production system would use a saga
pattern or compensating transactions here.
