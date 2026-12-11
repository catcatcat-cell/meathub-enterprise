# MeatHub Enterprise — Read-Only Integration API Documentation (`v1`)

This document specifies the **read-only REST API** for integrating **MeatHub Enterprise** with an authorized external reporting or business intelligence system (such as the **JO Company Centralized Management and Business Intelligence System**).

> **Scope & Access Model:** MeatHub Enterprise focuses solely on MeatHub operations. External integrations are strictly **read-only (`GET` only)** and never modify MeatHub records.

---

## 1. Approval Process & Permitted Data Access

1. **Client Registration & Scope Request:** The MeatHub System Administrator opens **Settings → Read-Only Integration API → Manage Tokens** (or calls `POST /api/integration/clients` as Admin) and registers the external integration client (`clientName`, technical contact email, and requested scopes).
2. **Scope Selection:** The Administrator selects exactly which read-only scopes the integration client may access:
   - `products`
   - `categories`
   - `inventory`
   - `customers` *(excludes password hashes)*
   - `staff` *(excludes password hashes)*
   - `orders`
   - `transactions`
   - `payments` *(excludes sensitive card numbers, CVVs, or payment passwords)*
3. **Approval / Revocation:** Only clients with status **`Approved`** are permitted to query data. The Administrator can update scopes, rotate tokens, or **`Revoke`** access immediately at any time.

---

## 2. Authentication

All `/api/integration/v1/*` endpoints (except `/docs`) require a valid approved Bearer token:

```http
Authorization: Bearer mhint_live_<your_token>
```
*(Alternative header: `X-API-Key: mhint_live_<your_token>`)*

- **Token Storage:** Only the SHA-256 hash (`token_hash`) is stored in TiDB Cloud (`integration_clients`).
- **Environment Override (Optional):** Setting `INTEGRATION_API_TOKEN` (and optional `INTEGRATION_API_SCOPES`) in Vercel environment variables is also supported for automated bootstrap access.
- **Read-Only Enforcement:** Any `POST`, `PUT`, `PATCH`, or `DELETE` request to `/api/integration/v1/*` returns `405 Method Not Allowed`.

---

## 3. Common Query Parameters (Pagination, Filtering & Sync)

| Parameter | Description |
|---|---|
| `page` | 1-based page number (default: `1`) |
| `limit` | Page size (default: `50`, max: `200`) |
| `updatedSince` / `since` | ISO-8601 timestamp (e.g. `2026-12-09T00:00:00Z`) returning records created/updated at or after that timestamp |
| `includeDeleted` | Set `true` on `products`, `categories`, or `inventory` to include a `deletions` array from `sync_deletions` |
| `search` | Case-insensitive search across ID and primary name/customer fields |

---

## 4. Available Endpoints

### `GET /api/integration/v1/docs`
Returns the machine-readable JSON documentation, scopes, filters, and schemas. *(Public)*

### `GET /api/integration/v1/health`
Verifies token authentication, approved scopes, and live TiDB Cloud connectivity.

**Sample Response (`200 OK`):**
```json
{
  "ok": true,
  "readOnly": true,
  "dbConnected": true,
  "client": {
    "id": "INT-M9K1A2-B4C",
    "clientName": "JO Company BI System",
    "scopes": ["products", "categories", "inventory", "customers", "orders", "transactions", "payments"],
    "approvedBy": "Admin@gmail.com",
    "approvedAt": "2026-12-11T14:25:00.000Z"
  },
  "serverTime": "2026-12-11T14:30:00.000Z"
}
```

---

### `GET /api/integration/v1/products` *(Scope: `products`)*
Filters: `category`, `status` (`In Stock`, `Low Stock`, `Out of Stock`), `search`, `updatedSince`, `includeDeleted=true`, `page`, `limit`.

**Fields:** `id`, `name`, `category`, `unit`, `price`, `stock`, `reorderLevel`, `status`, `batchNumber`, `expirationDate`, `image`, `description`, `createdAt`, `updatedAt`.

**Sample Response:**
```json
{
  "data": [
    {
      "id": "FM-001",
      "name": "Fresh Pork Belly",
      "category": "Fresh Meat",
      "unit": "kg",
      "price": 320,
      "stock": 35,
      "reorderLevel": 8,
      "status": "In Stock",
      "batchNumber": "B-FM-2612A",
      "expirationDate": "2026-12-14",
      "image": "images/products/pork-belly.jpg",
      "description": "Choice fresh pork belly slab...",
      "createdAt": "2026-12-09T04:49:58.000Z",
      "updatedAt": "2026-12-10T15:00:12.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 50, "totalPages": 1, "hasMore": false },
  "sync": { "serverTime": "2026-12-11T14:30:00.000Z", "updatedSince": null }
}
```

---

### `GET /api/integration/v1/categories` *(Scope: `categories`)*
Filters: `status`, `search`, `updatedSince`, `includeDeleted=true`, `page`, `limit`.

**Fields:** `id`, `name`, `description`, `status`, `productCount`, `createdAt`, `updatedAt`.

---

### `GET /api/integration/v1/inventory` *(Scope: `inventory`)*
Filters: `category`, `status`, `search`, `updatedSince`, `includeDeleted=true`, `page`, `limit`.

**Fields:** `id`, `productName`, `category`, `quantityOnHand`, `unit`, `reorderLevel`, `stockStatus`, `batchNumber`, `expirationDate`, `createdAt`, `updatedAt`, plus `recentStockMovements`.

---

### `GET /api/integration/v1/customers` *(Scope: `customers`)*
Filters: `status` (`Active`, `Inactive`), `search`, `updatedSince`, `page`, `limit`.

**Fields:** `id`, `fullName`, `username`, `email`, `contact`, `address`, `status`, `createdAt`, `updatedAt`. *(Password hashes are never exposed.)*

---

### `GET /api/integration/v1/orders` *(Scope: `orders`)*
Filters: `orderStatus`, `paymentStatus`, `customerId`, `dateFrom`, `dateTo`, `search`, `updatedSince`, `page`, `limit`.

**Fields:** `id`, `customerId`, `customerName`, `date`, `fulfillment`, `address`, `paymentMethod`, `paymentStatus`, `orderStatus`, `deliveryFee`, `subtotal`, `totalAmount`, `stockDeducted`, `items`, `timeline`, `createdAt`, `updatedAt`.

---

### `GET /api/integration/v1/transactions` *(Scope: `transactions`)*
Filters: `paymentMethod`, `paymentStatus`, `dateFrom`, `dateTo`, `search`, `updatedSince`, `page`, `limit`.

**Fields:** `id`, `orderId`, `customerName`, `txDate`, `paymentMethod`, `transactionReference`, `subtotal`, `totalAmount`, `paymentStatus`, `createdAt`, `updatedAt`.

---

### `GET /api/integration/v1/payments` *(Scope: `payments`)*
Filters: `paymentMethod`, `paymentStatus`, `dateFrom`, `dateTo`, `search`, `updatedSince`, `page`, `limit`.

**Fields:** `paymentRecordId`, `orderId`, `customerName`, `paymentDate`, `paymentMethod`, `transactionReference`, `amount`, `paymentStatus`, `createdAt`, `updatedAt`.

**Sample Response:**
```json
{
  "data": [
    {
      "paymentRecordId": "TXN-2026-81426",
      "orderId": "ORD-2026-80964",
      "customerName": "Maria Santos Test",
      "paymentDate": "2026-12-10",
      "paymentMethod": "GCash",
      "transactionReference": "GCASH-902184712",
      "amount": 370,
      "paymentStatus": "Paid",
      "createdAt": "2026-12-10T15:00:12.000Z",
      "updatedAt": "2026-12-10T15:00:12.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 6, "totalPages": 1, "hasMore": false },
  "sync": { "serverTime": "2026-12-11T14:30:00.000Z", "updatedSince": null }
}
```

---

### `GET /api/integration/v1/deletions` *(Scope: any approved token)*
Filters: `entityType` (`products`, `categories`), `since` / `updatedSince`, `page`, `limit`.

**Sample Response:**
```json
{
  "data": [
    {
      "deletionId": "DEL-M9K1Z2-9AF",
      "entityType": "products",
      "recordId": "FM-099",
      "deletedAt": "2026-12-11T14:15:00.000Z"
    }
  ],
  "pagination": { "page": 1, "limit": 50, "total": 1, "totalPages": 1, "hasMore": false },
  "sync": { "serverTime": "2026-12-11T14:30:00.000Z", "since": "2026-12-11T00:00:00Z" }
}
```
