# Medication Inventory API

## Prerequisites

- Docker and Docker Compose
- Node.js and npm if running outside Docker

## Getting Started

### 1. Clone the project, and if we want to run it without docker configure environment

Default `.env` values:

```
DATABASE_URL="postgresql://user:password@localhost:5433/mydb"
PORT=5000
```

### 2. Start with Docker Compose

```bash
docker compose up --build
```

This will:

- Start a PostgreSQL 17 database
- Run Prisma migrations
- Seed the database with sample users and medications
- Start the API server on `http://localhost:5000`

### 3. Verify

Swagger is available at `http://localhost:5000/api-docs`.

---

## Running Without Docker

```bash
npm install
npx prisma generate
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

---

## ENDPOINTS

GET /users - Gives a list of seeded users, made for easier testing. Use nurseId and witnessId for transactions.

GET /health - Basic health check

GET /medications - Lists out all of the medications. Has pagination, limit query (items per page), query by shecule (II, III, IV, V), query by medication name (case-insensitive), soryBy
GET /medications/{id} - Get medication with transaction history

GET /transactions - List out all of the transactions. Query by: age, type (CHECKOUT, RETURN, WASTE), medicationId
POST /transactions - Creates a transaction.

```json
{
  "type": "WASTE",
  "quantity": 5,
  "notes": "...", // Notes is optional, but mandetory for WASTE type of transaction, by default it's null.
  "medicationId": "457bc5cf-f00b-4cdd-97b3-12380aba2978",
  "nurseId": "3bd4ce21-5d57-4db0-8c35-50841c66db9c", // id has to belong to nurse
  "witnessId": "aaae17ad-c07e-4d7e-bc48-affc3d54acea" // id has to belong to witness
}
```

GET /audit-log - List of all audit log entries

---

## Tests

Tests use Vitest with Supertest. The database is fully mocked so no running database is needed.

```bash
npm test
```

### What is tested

Tests cover `POST /api/transactions`:

- Success: creating CHECKOUT and WASTE transactions
- Validation: missing fields, invalid UUIDs, invalid enum values, quantity < 1
- Business logic: non-existent medication/nurse (404), wrong roles, nurse and witness being the same person, insufficient stock, WASTE without notes, CHECKOUT/RETURN without quantity
- Stock calculation: CHECKOUT decreases stock, RETURN increases stock, WASTE does not change stock
