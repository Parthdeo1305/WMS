# WMS Developer Guide (Implementation Notes)

This document explains *how the code works* for the core parts that usually cause confusion during setup or feature work:

- Outbound FIFO creation (transactions, locking, foreign keys)
- DB migrations (manual scripts and outbound auto-migrate)
- Frontend theming + dark mode (where it lives and how it's wired)

---

## Backend: Outbound FIFO (create order)

**Key files**

- Route/controller: `backend/routes/outboundRoutes.js`, `backend/controllers/outboundController.js`
- Business logic + SQL: `backend/models/outboundModel.js`
- DB pool: `backend/config/db.js`
- Tables: `outbound`, `outbound_items`, `inventory`

### What happens when the UI creates an outbound order

The UI calls:

- `POST /api/outbound` with `{ product_name, quantity, customer_name, dispatch_date, reference, destination, location?, order_number? }`

The backend calls `Outbound.create(...)` in `backend/models/outboundModel.js`, which runs as **one MySQL transaction**:

1. `BEGIN` transaction.
2. **Insert the outbound header row first** into `outbound`.
   - This is required because `outbound_items.outbound_id` is a foreign key referencing `outbound.outbound_id`.
   - The row is inserted with `fulfilled_quantity = 0` and `allocations_json = []` initially.
3. Load inventory batches for the product in FIFO order using:
   - `ORDER BY created_at ASC, inventory_id ASC`
   - `FOR UPDATE` to lock the rows during the transaction and prevent two concurrent requests from consuming the same stock.
4. For each batch, deduct inventory and insert one allocation row into `outbound_items`.
5. If stock is sufficient, update the header row:
   - `fulfilled_quantity = requested quantity`
   - `allocations_json = JSON.stringify(allocations)`
6. `COMMIT`.
7. If any step fails, `ROLLBACK` is executed so you don't end up with partial deductions or half-created orders.

### Why `FOR UPDATE` is used

Without row locks, two outbound requests can read the same inventory rows and both think stock is available. With `FOR UPDATE`, the rows are locked until commit/rollback, so concurrent requests serialize correctly for those rows.

---

## Backend: DB scripts + outbound auto-migration

**Key files**

- Apply SQL helper: `backend/db/applySqlFile.js`
- CLI runner used by npm scripts: `backend/db/run-sql-file.js`
- Outbound migration: `backend/db/migrate-add-outbound-module.sql`
- Auto-migrate logic: `backend/db/autoMigrateOutbound.js`
- NPM scripts: `package.json`

### The main DB commands (local dev)

- `npm run db:reset`
  - Drops + recreates the database using `backend/db/schema.sql`.
- `npm run db:migrate:outbound`
  - Applies `backend/db/migrate-add-outbound-module.sql` (safe to run multiple times).
- `npm run db:migrate:enforce`
  - Applies `backend/db/migrate-enforce-keys-and-fks.sql` (brings legacy schemas forward, adds keys/FKs).

### Outbound auto-migrate on backend start

In non-production by default (`NODE_ENV != production`), the backend runs an outbound precheck on startup:

- If `outbound`/`outbound_items` tables or required outbound columns are missing, it automatically applies `migrate-add-outbound-module.sql`.

**Control knob**

- Set `WMS_AUTO_MIGRATE=false` in `backend/.env` to disable the startup auto-migration.

**Why this exists**

This prevents "Database schema mismatch" errors during local dev when a DB exists but is missing the newer outbound tables/columns.

---

## Frontend: Theming + Dark Mode

**Key files**

- Color mode state/persistence: `frontend/src/theme/colorMode.tsx`
- Theme builder: `frontend/src/theme/buildTheme.ts`
- App wiring: `frontend/src/App.tsx`
- Toggles:
  - Header: `frontend/src/layout/DashboardLayout.tsx`
  - Login screen: `frontend/src/pages/LoginPage.tsx`

### How the theme is built and applied

1. `ColorModeProvider` decides a resolved palette mode:
   - user setting in localStorage key `wms.colorMode`: `light | dark | system`
   - if `system`, it follows the OS preference via `(prefers-color-scheme: dark)`
2. `App.tsx` reads the resolved mode and creates an MUI theme via `buildTheme(mode)`.
3. The app is wrapped in MUI `ThemeProvider` + `CssBaseline`, so MUI components automatically adapt.

### Where the UI toggle lives

- The AppBar includes a moon/sun icon button that calls `toggle()` from `useColorMode()`.
- The Login screen includes the same toggle for convenience.

---

## Troubleshooting quick hits

- "Database schema mismatch" in API responses:
  - Run `npm run db:reset` (destructive) OR `npm run db:migrate:outbound`, then restart the backend.
- Outbound FK errors (e.g., inserting `outbound_items`):
  - Ensure the `outbound` header insert happens before writing `outbound_items` (this is handled in `backend/models/outboundModel.js`).
- Dark mode not persisting:
  - Check localStorage `wms.colorMode` and ensure the app is wrapped in `ColorModeProvider` in `frontend/src/App.tsx`.

