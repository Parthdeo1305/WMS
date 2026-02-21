## WMS API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require an `Authorization: Bearer <token>` header obtained from `POST /auth/login`.

### Database setup (local dev)

If you see `Database schema mismatch` from the dashboard endpoints, initialize/reset the DB:

```bash
# Drops + recreates the DB and seeds sample data (destructive)
npm run db:reset
```

If your tables exist but Gate-In / Shipments / Inventory are empty, seed sample data without dropping/truncating:

```bash
npm run db:seed
```

If `db:seed` fails with errors like `Unknown column 'gate_in_id'`, your DB is on the legacy numeric-id schema.
Migrate it first, then re-run the seed:

```bash
npm run db:migrate:enforce
npm run db:seed
```

If you have an older DB (numeric IDs) and want to migrate it instead:

```bash
npm run db:migrate:enforce
npm run db:migrate:outbound
```

Note: In non-production (`NODE_ENV != production`), the backend will automatically apply the outbound migration on startup if it detects missing outbound tables/columns. Set `WMS_AUTO_MIGRATE=false` to disable.

---

### Auth

- **POST** `/auth/login`

  - **Body**:

    ```json
    { "email": "admin@wms.local", "password": "Admin@123" }
    ```

  - **Response**:

    ```json
    {
      "user": { "name": "Admin User", "email": "admin@wms.local", "role": "admin" },
      "token": "jwt-token"
    }
    ```

- **POST** `/auth/register` (Admin only in UI; API does not enforce but recommended)

  - **Body**:

    ```json
    {
      "name": "Staff User",
      "email": "staff@company.com",
      "password": "Secret123",
      "role": "staff"
    }
    ```

---

### Gate-In

- **GET** `/gate-in` (Admin/Staff)

  - **Query params (optional)**:
    - `search`: matches vehicle, driver, or supplier
    - `driver_name`: exact driver filter
    - `supplier`
    - `material_type`

- **POST** `/gate-in` (Admin/Staff)

  - **Body**:

    ```json
    {
      "vehicle_number": "MH12AB1234",
      "driver_name": "Ramesh Kumar",
      "supplier": "ABC Supplier",
      "material_type": "Electronics"
    }
    ```

- **PUT** `/gate-in/:gate_in_id` (Admin/Staff)

  - **Body**: any subset of gate-in fields, e.g.

    ```json
    { "supplier": "Updated Supplier" }
    ```

- **GET** `/gate-in/driver-mapping` (Admin/Staff)

  - **Query params (optional)**:
    - `search`: matches driver name, material type, supplier, or vehicle number

  - **Response**:

    ```json
    [
      {
        "driver_name": "Ramesh Kumar",
        "total_deliveries": 3,
        "total_material_types": 2,
        "first_delivery_time": "2026-02-08T04:30:00.000Z",
        "last_delivery_time": "2026-02-10T11:15:00.000Z",
        "material_types": ["Electronics", "Furniture"],
        "history": [
          {
            "gate_in_id": "GIN-000012",
            "vehicle_number": "MH12AB1234",
            "supplier": "ABC Supplier",
            "material_type": "Electronics",
            "gate_in_time": "2026-02-10T11:15:00.000Z"
          }
        ]
      }
    ]
    ```

---

### Shipments (Inbound)

- **GET** `/shipments` (Admin/Staff)

  - **Query params (optional)**:
    - `gate_in_id`
    - `search` (matches shipment ID, product, batch, location, or gate-in ID)

- **POST** `/shipments` (Admin/Staff)

  - **Body**:

    ```json
    {
      "gate_in_id": "GIN-000001",
      "shipment_id": "INB-1004",
      "product_name": "Pallet Rack",
      "quantity": 20,
      "batch_number": "BATCH-PR-001",
      "warehouse_location": "LOC-001"
    }
    ```

- **PUT** `/shipments/:shipment_id` (Admin/Staff)

  - **Body**: any subset of shipment fields.

- **DELETE** `/shipments/:shipment_id` (Admin only)

---

### Inventory

- **GET** `/inventory` (Admin/Staff)

  - **Query params**:
    - `search` (optional)
    - `page` (1-based, default 1)
    - `pageSize` (default 10)

  - **Response**:

    ```json
    {
      "items": [
        {
          "inventory_id": "INV-00000001",
          "product_name": "LED TV 42\"",
          "quantity": 50,
          "location": "LOC-001",
          "batch_number": "BATCH-EL-001",
          "updated_at": "2026-02-09T07:00:00.000Z"
        }
      ],
      "total": 3
    }
    ```

- **POST** `/inventory` (Admin)

  - **Body**:

    ```json
    {
      "product_name": "LED TV 65\"",
      "quantity": 10,
      "location": "LOC-003",
      "batch_number": "BATCH-EL-003"
    }
    ```

- **PUT** `/inventory/:inventory_id` (Admin)

  - **Body**: any subset of inventory fields.

- **DELETE** `/inventory/:inventory_id` (Admin)

- **GET** `/inventory/dashboard/summary` (Admin/Staff)

  - **Response**:

    ```json
    {
      "totalProducts": 3,
      "totalStockUnits": 63,
      "lowStock": 2,
      "outOfStock": 1,
      "totalLocations": 3,
      "shipmentsToday": 4,
      "activeSuppliers": 5,
      "recentInbound": [
        {
          "shipment_id": "INB-1001",
          "product_name": "LED TV 42\"",
          "quantity": 50,
          "supplier": "ABC Supplier",
          "vehicle_number": "MH12AB1234",
          "created_at": "2026-02-09T07:00:00.000Z"
        }
      ],
      "lowStockItems": [
        {
          "inventory_id": "INV-00000008",
          "product_name": "Office Chair",
          "quantity": 4,
          "location": "LOC-002",
          "batch_number": "BATCH-FUR-001",
          "updated_at": "2026-02-10T08:00:00.000Z"
        }
      ],
      "outOfStockItems": [],
      "topLocations": [
        {
          "location": "LOC-001",
          "product_count": 2,
          "total_units": 55
        }
      ],
      "topSuppliers": [
        {
          "supplier": "ABC Supplier",
          "inbound_shipments": 4,
          "total_units": 120
        }
      ],
      "recentUpdatedProducts": [
        {
          "inventory_id": "INV-00000001",
          "product_name": "LED TV 42\"",
          "quantity": 50,
          "location": "LOC-001",
          "batch_number": "BATCH-EL-001",
          "updated_at": "2026-02-10T08:00:00.000Z"
        }
      ]
    }
    ```

---

### Locations (Master)

- **GET** `/locations` (Admin/Staff)

- **POST** `/locations` (Admin)

  - **Body**:

    ```json
    { "name": "LOC-051" }
    ```

- **DELETE** `/locations/:name` (Admin)

  - Deleting a location that is referenced by inventory and/or shipments will fail.

---

### Categories (Master)

- **GET** `/categories` (Admin/Staff)

- **POST** `/categories` (Admin)

  - **Body**:

    ```json
    { "name": "Electronics" }
    ```

- **DELETE** `/categories/:name` (Admin)

---

### Database Notes

- Primary keys use business identifiers (no numeric `id` columns): `users.email`, `locations.name`, `categories.name`, `gate_in.gate_in_id`, `shipments.shipment_id`, `inventory.inventory_id`, `outbound.outbound_id`.
- Foreign keys are enforced where logically possible (inventory/location/category; shipments/gate-in/location).

---

### Outbound (FIFO Dispatch)

- **GET** `/outbound` (Admin/Staff)

  - **Query params (optional)**:
    - `search`
    - `page` (1-based, default 1)
    - `pageSize` (default 10)

  - **Response**:

    ```json
    {
      "items": [
        {
          "outbound_id": "OUT-...",
          "order_number": "OB-20260217-ABC123",
          "customer_name": "ACME Retail",
          "dispatch_date": "2026-02-20",
          "status": "created",
          "product_name": "LED TV 42 inch",
          "requested_quantity": 10,
          "fulfilled_quantity": 10,
          "reference": "REF-001",
          "destination": "Mumbai DC",
          "created_at": "2026-02-17T12:00:00.000Z"
        }
      ],
      "total": 1
    }
    ```

- **GET** `/outbound/:outbound_id` (Admin/Staff)

  - **Response**: outbound header + `allocations` (batch-level deductions)

- **POST** `/outbound` (Admin/Staff)

  - **Body**:

    ```json
    {
      "product_name": "LED TV 42 inch",
      "quantity": 70,
      "dispatch_date": "2026-02-20",
      "customer_name": "ACME Retail",
      "reference": "REF-001",
      "destination": "Mumbai DC"
    }
    ```

  - **Notes**:
    - Deducts stock using strict FIFO (`inventory.created_at` oldest first).
    - Uses MySQL transaction + `SELECT ... FOR UPDATE` row locks to prevent parallel over-deduction.
    - On insufficient stock returns **409** `{ "code": "INSUFFICIENT_STOCK", "message": "..." }`.

- **GET** `/outbound/products` (Admin/Staff)

  - Returns distinct products from inventory with `available_quantity` (sum of quantities).

- **GET** `/outbound/availability?product_name=...` (Admin/Staff)

  - Returns total available + batch-wise stock ordered by oldest first.


