# ShopEase — Inventory Service

Manages product catalog and stock levels. Part of the ShopEase microservices system
(Order Service, Inventory Service, Notification Service).

## Setup

1. Install dependencies:
   ```
   npm install
   ```

2. Create your `.env` file from the example:
   ```
   cp .env.example .env
   ```
   Fill in your MySQL credentials. Make sure `JWT_SECRET` is the **same value**
   used in the Order Service's `.env`, since Order Service will call this
   service's protected `/reserve` endpoint using a token it issues.

3. Create the database and seed sample data:
   ```
   mysql -u root -p < seed.sql
   ```

4. Run the service:
   ```
   npm start
   ```
   Server runs on `http://localhost:4001` by default.

5. Get a test token for Postman (until Order Service's login endpoint exists):
   ```
   node generate-test-token.js
   ```

## Endpoints

| Method | Endpoint                  | Auth | Description                                  |
|--------|----------------------------|------|-----------------------------------------------|
| GET    | /api/products               | Public | List all products |
| GET    | /api/products/:id           | Public | Get one product |
| POST   | /api/products                | JWT | Create a new product |
| PUT    | /api/products/:id            | JWT | Update a product |
| DELETE | /api/products/:id            | JWT | Delete a product |
| PUT    | /api/products/:id/reserve    | JWT | Reserve (decrement) stock — called by Order Service |

## Sample requests

**POST /api/products**
```json
{
  "name": "Wireless Mouse",
  "price": 349.00,
  "stock_quantity": 50
}
```

**PUT /api/products/1/reserve**
```json
{ "quantity": 2 }
```
Returns `409 Conflict` if `quantity` requested exceeds available stock — this is
the simulated downstream-failure scenario required by the rubric.

## Notes

- Stock reservation (`reserveStock` in `productModel.js`) uses a single atomic
  `UPDATE ... WHERE stock_quantity >= ?` query so two simultaneous orders can't
  both succeed in overselling the same item.
- All state-changing endpoints (POST/PUT/DELETE) require `Authorization: Bearer <token>`.
- GET endpoints are intentionally left public to demonstrate secured vs. unsecured
  access, per the project requirements.
