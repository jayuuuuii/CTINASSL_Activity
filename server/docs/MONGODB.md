# Using MongoDB

The backend stores its data in MongoDB when `MONGODB_URI` is set in `server/.env`.
Without it, it uses the JSON files in `data/` (the automated tests use that mode).

## Setup (local MongoDB + Compass)

1. Make sure the **MongoDB Server** Windows service is running
   (Compass can connect to `mongodb://127.0.0.1:27017`).
2. In the `server` folder:
   ```
   npm install
   copy .env.example .env
   ```
   `.env` already contains `MONGODB_URI=mongodb://127.0.0.1:27017/shelfwork`.
3. Load data into MongoDB, choosing one:
   - `npm run import-json` copies your current `data/*.json` files into MongoDB.
   - `npm run reset-data` writes fresh sample data to the JSON files **and** MongoDB.
4. `npm start`. The terminal shows `Storage: MongoDB (...)`.
5. In Compass, refresh the connection: the `shelfwork` database appears with
   8 collections.

## Collections

| Collection | Key field | Links to |
|---|---|---|
| categories | categoryId | |
| suppliers | supplierId | |
| products | productId | category (name), supplier (name) |
| users | userId | |
| orders | orderId | userId → users, paymentId → payments, items[].productId → products |
| payments | paymentId | orderId → orders, userId → users |
| transactions | transactionId | productId → products, referenceId → orders (when referenceType is ORDER) |
| carts | userId | userId → users, items[].productId → products |

The schemas are in `models/index.js`. Unique indexes: every key field, plus `users.email`.
The app's own IDs (`PRD-00000001`, `ORD-...`) are kept; MongoDB's `_id` is internal only.

## How saving works

`utils/fileStore.js` chooses the storage. `utils/mongoStore.js` implements the
MongoDB version with the same functions as the JSON version, so the services
and API are unchanged. Only changed documents are written.

A standalone local MongoDB has no multi-document transactions. When one action
changes several collections (placing an order changes orders, products,
transactions, payments and carts), the store snapshots them first and puts them
back if any write fails, so an order is never half-saved. Requests are also
processed one at a time on the server.

## Troubleshooting

- `Could not connect to MongoDB` — the service isn't running, or use `127.0.0.1` instead of `localhost`.
- Terminal says `Storage: JSON files` — `.env` is missing from the `server` folder or has no `MONGODB_URI`.
- Database doesn't show in Compass — run `npm run import-json` or `npm run reset-data`, then refresh. MongoDB only lists databases that contain data.
- Running the tests against MongoDB: `set TEST_MONGODB_URI=mongodb://127.0.0.1:27017/shelfwork_test` then `npm test` (use a throwaway database; it is wiped).
