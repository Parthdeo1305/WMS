# WMS - Complete Architecture, Workflows & File Guide

This document explains the **Warehouse Management System (WMS)** from scratch to advance: architecture, every workflow, how it works, and what each file does.

---

## Table of Contents

1. [High-Level Architecture](#1-high-level-architecture)
2. [How the Three Layers Connect](#2-how-the-three-layers-connect)
3. [Application Workflows (Step by Step)](#3-application-workflows-step-by-step)
4. [Request Flow (Frontend -> Backend -> Database)](#4-request-flow-frontend--backend--database)
5. [File-by-File Explanation](#5-file-by-file-explanation)
6. [API Endpoints Summary](#6-api-endpoints-summary)
7. [Database Tables & Relationships](#7-database-tables--relationships)

---

## 1. High-Level Architecture

```
+---------------------------+     HTTP/JSON      +---------------------------+        SQL        +------------------+
| Frontend (React + Vite)   | <--------------->  | Backend (Node + Express)  | <------------->  | MySQL (wms_db)   |
| - UI + routing + theme    |                    | - Auth + validations      |                 | - tables + data  |
| - Calls /api via axios    |                    | - Business logic/models   |                 |                  |
+---------------------------+                    +---------------------------+                 +------------------+
```

**In one sentence:** The **frontend** calls the **backend** over HTTP; the **backend** runs business logic and talks to the **database**; the frontend never touches the database.

---

## 2. How the Three Layers Connect

| Connection | How It Works |
|------------|--------------|
| **Frontend <-> Backend** | Frontend uses **axios** to send HTTP requests to `http://localhost:5000/api`. The base URL is set in **AuthContext.tsx** (`API_BASE`). After login, every request includes the header `Authorization: Bearer <token>`. |
| **Backend <-> Database** | Backend uses **config/db.js**, which creates a MySQL connection pool. Every **model** (e.g. `inventoryModel.js`) imports this pool and runs `pool.query(...)` to execute SQL. |

---

## 3. Application Workflows (Step by Step)

### 3.1 Login Workflow

```
User opens app
    -> App.tsx checks route: /login -> LoginPage.tsx
User enters email & password, clicks Sign In
    -> LoginPage calls AuthContext.login(email, password)
    -> AuthContext: axios.post(API_BASE + '/auth/login', { email, password })
    -> Backend: authRoutes.js -> auth middleware (no token yet) -> authController.login
    -> authController: User.findByEmail(email), bcrypt.compare(password), JWT sign
    -> userModel: SELECT from users table
    -> Backend returns { user, token }
    -> AuthContext: saves token & user in state + localStorage, sets axios header
    -> LoginPage: navigate('/') -> Dashboard
```

**Files involved:**  
Frontend: `LoginPage.tsx`, `AuthContext.tsx`, `App.tsx`  
Backend: `authRoutes.js`, `authController.js`, `userModel.js`  
Database: `users` table

---

### 3.2 Dashboard Workflow

```
User is logged in, visits / (Dashboard)
    -> App: ProtectedRoute allows -> DashboardLayout -> DashboardHome
    -> DashboardHome: useEffect -> axios.get(API_BASE + '/inventory/dashboard/summary')
    -> Backend: inventoryRoutes.js GET /dashboard/summary -> auth middleware -> inventoryController.getDashboard
    -> getDashboard: Inventory.getDashboardStats() + Location.findAll() + Location.count()
    -> inventoryModel: multiple SQL (counts, low stock, top locations, recent inbound, etc.)
    -> locationModel: SELECT from locations
    -> Backend returns one JSON: { totalProducts, lowStock, totalLocations, locationList, ... }
    -> DashboardHome: setState(data) -> renders cards and dialogs
```

**Files involved:**  
Frontend: `DashboardHome.tsx`, `DashboardLayout.tsx`, `App.tsx`, `AuthContext` (token)  
Backend: `inventoryRoutes.js`, `inventoryController.js`, `inventoryModel.js`, `locationModel.js`  
Database: `inventory`, `locations`, `shipments`, `gate_in`

---

### 3.3 Inventory Page Workflow

**Loading the page:**

```
User clicks Inventory in sidebar
    -> DashboardLayout: Link to /inventory -> InventoryPage.tsx
    -> InventoryPage: three useEffects run in parallel
        1. axios.get(API_BASE + '/locations')  -> fill location dropdown
        2. axios.get(API_BASE + '/categories') -> fill category dropdown
        3. axios.get(API_BASE + '/inventory', { params: { page, pageSize } }) -> fill table
    -> Backend: locationRoutes, categoryRoutes, inventoryRoutes (GET)
    -> Controllers -> Models -> SQL (locations, categories, inventory tables)
    -> Frontend receives arrays/list -> setState -> dropdowns and table render
```

**Adding new inventory:**

```
User fills form (product, quantity, location, category, batch), clicks Save
    -> InventoryPage: axios.post(API_BASE + '/inventory', form)
    -> Backend: inventoryRoutes POST / -> auth(['admin']) -> validation -> inventoryController.createInventory
    -> createInventory: Location.findByName(location), Category.findByName(category) [if provided]
    -> If invalid location/category -> 400 error
    -> Inventory.create(...) -> inventoryModel: INSERT INTO inventory
    -> Backend returns 201 + created item
    -> Frontend: clear form, refetch list (GET /inventory again)
```

**Files involved:**  
Frontend: `InventoryPage.tsx`  
Backend: `inventoryRoutes.js`, `inventoryController.js`, `inventoryModel.js`, `locationModel.js`, `categoryModel.js`  
Database: `inventory`, `locations`, `categories`

---

### 3.4 Gate-In Page Workflow

```
User visits /gate-in
    -> GateInPage: axios.get(API_BASE + '/gate-in') with optional filters
    -> Backend: gateInRoutes GET / -> gateInController.getGateIns -> gateInModel.findAll
    -> SQL: SELECT from gate_in (with filters)
    -> Frontend: displays list; can POST (add) or PUT (edit) via same route group
```

**Files involved:**  
Frontend: `GateInPage.tsx`  
Backend: `gateInRoutes.js`, `gateInController.js`, `gateInModel.js`  
Database: `gate_in`

---

### 3.5 Shipments Page Workflow

```
User visits /shipments
    -> ShipmentsPage: GET /locations (dropdown), GET /shipments (list)
    -> Add shipment: POST /shipments (gate_in_id, product_name, quantity, batch_number, warehouse_location)
    -> Backend validates warehouse_location exists in locations table
    -> shipmentModel: INSERT into shipments
```

**Files involved:**  
Frontend: `ShipmentsPage.tsx`  
Backend: `shipmentRoutes.js`, `shipmentController.js`, `shipmentModel.js`, `locationRoutes.js`, `locationModel.js`  
Database: `shipments`, `gate_in`, `locations`

---

### 3.6 Settings Page Workflow

```
User visits /settings
    -> SettingsPage: GET /locations, GET /categories
    -> Add location: POST /locations { name }
    -> Delete location: DELETE /locations/:name
    -> Add category: POST /categories { name }
    -> Delete category: DELETE /categories/:name
    -> Backend: locationController/categoryController -> locationModel/categoryModel -> SQL
```

**Files involved:**  
Frontend: `SettingsPage.tsx`  
Backend: `locationRoutes.js`, `categoryRoutes.js`, `locationController.js`, `categoryController.js`, `locationModel.js`, `categoryModel.js`  
Database: `locations`, `categories`

---

## 4. Request Flow (Frontend -> Backend -> Database)

For **any** API call (e.g. "Get inventory list"):

```
1. FRONTEND (e.g. InventoryPage.tsx)
   -> axios.get('http://localhost:5000/api/inventory', { headers: { Authorization: 'Bearer ...' } })

2. BACKEND - server.js
   -> Receives request at /api/inventory (because app.use('/api/inventory', inventoryRoutes))

3. BACKEND - inventoryRoutes.js
   -> GET '/' matches -> runs auth(['admin','staff']) then inventoryController.getInventory

4. BACKEND - middleware/auth.js
   -> Reads Bearer token, verifies JWT, sets req.user; if invalid -> 401

5. BACKEND - inventoryController.js
   -> getInventory(req, res): reads query (search, page, pageSize)
   -> calls Inventory.findAll({ search, page, pageSize })

6. BACKEND - inventoryModel.js
   -> const pool = require('../config/db')
   -> pool.query('SELECT ... FROM inventory ...')
   -> Returns { items: rows, total }

7. BACKEND - controller sends res.json(result)

8. FRONTEND
   -> res.data received -> setItems(res.data.items), setTotal(res.data.total) -> UI updates
```

---

## 5. File-by-File Explanation

### Root

| File | Purpose |
|------|---------|
| **package.json** | Root package for the **backend**: lists Express, mysql2, JWT, bcrypt, etc. Scripts: `npm run dev` (nodemon backend), `npm start` (node backend). |

---

### Frontend

| File | Purpose |
|------|---------|
| **frontend/package.json** | Frontend app: React, Vite, MUI, axios, react-router. Scripts: `npm run dev` (start dev server), `npm run build` (production build). |
| **frontend/index.html** | Single HTML page; has `<div id="app">` and loads `src/main.tsx`. The whole React app mounts here. |
| **frontend/vite.config.ts** | Vite config: React plugin, dev server port (e.g. 5173). |
| **frontend/src/main.tsx** | **Entry point:** Renders the React app into `#app`, wraps with BrowserRouter and StrictMode. |
| **frontend/src/App.tsx** | **Root component:** Wraps the app in `ColorModeProvider` (dark mode), builds the MUI theme via `buildTheme(mode)`, sets up `AuthProvider`, and defines routes: `/login` and `/` (ProtectedRoute + DashboardLayout) with child pages. |
| **frontend/src/theme/colorMode.tsx** | Dark mode state + persistence: stores `wms.colorMode` in localStorage, supports `light`/`dark`/`system`, and exposes `toggle()` + current resolved MUI palette mode. |
| **frontend/src/theme/buildTheme.ts** | Theme factory: returns an MUI theme for light/dark, plus component overrides (Paper/Card/Button/Table, etc.) for a more modern look in both modes. |
| **frontend/src/context/AuthContext.tsx** | **Central place for API and login:** Defines `API_BASE = 'http://localhost:5000/api'`. Provides login(), logout(), user, token. On login: POST /auth/login, save token + user, set `axios.defaults.headers.common.Authorization = 'Bearer ' + token`. On load: restore token from localStorage so every axios request sends the token. |
| **frontend/src/layout/DashboardLayout.tsx** | **Layout after login:** Top bar (title, user name, logout, dark-mode toggle), side drawer (nav links), and `<Outlet />` where the current page renders. |
| **frontend/src/pages/LoginPage.tsx** | Login/signup form; calls AuthContext.login() or POST /auth/register; includes a dark-mode toggle; shows errors; on success navigates to /. |
| **frontend/src/pages/DashboardHome.tsx** | Dashboard: fetches GET /inventory/dashboard/summary, shows metric cards and detail dialogs. |
| **frontend/src/pages/GateInPage.tsx** | Gate-In: GET/POST/PUT /gate-in; list and form for vehicle/supplier records. |
| **frontend/src/pages/ShipmentsPage.tsx** | Shipments: GET /locations, GET /shipments, POST /shipments; location dropdown from API. |
| **frontend/src/pages/InventoryPage.tsx** | Inventory: GET /locations, /categories, /inventory; POST /inventory; location and category dropdowns; table with search and pagination. |
| **frontend/src/pages/SettingsPage.tsx** | Settings: GET/POST/DELETE /locations and /categories; manage master data for the app. |
| **frontend/src/style.css** | Global CSS (if any); imported in main.tsx. |

---

### Backend

| File | Purpose |
|------|---------|
| **backend/server.js** | **Entry point:** Loads .env, creates Express app, CORS, express.json(), mounts routes under /api (auth, gate-in, shipments, inventory, locations, categories, outbound), GET /api/health, global error handler, listens on PORT (5000). On startup (non-production by default) it also runs outbound auto-migration; see `backend/db/autoMigrateOutbound.js`. |
| **backend/.env** | Environment config: DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, PORT, JWT_SECRET, FRONTEND_ORIGIN. Not committed to git. |
| **backend/config/db.js** | **Database connection:** Reads env, creates mysql2 pool, exports it. All models require this and use pool.query() to run SQL. |
| **backend/middleware/auth.js** | **Auth middleware:** Reads Authorization header, verifies JWT, sets req.user. Optional role check (e.g. auth(['admin'])). Returns 401/403 if invalid. |
| **backend/routes/authRoutes.js** | POST /login, POST /register; validation; calls authController. |
| **backend/routes/gateInRoutes.js** | GET /, POST /, PUT /:gate_in_id (and optional driver-mapping); auth and validation; gateInController. |
| **backend/routes/shipmentRoutes.js** | GET /, POST /, PUT /:shipment_id, DELETE /:shipment_id; auth and validation; shipmentController. |
| **backend/routes/inventoryRoutes.js** | POST / (create), GET / (list), GET /dashboard/summary, PUT /:inventory_id, DELETE /:inventory_id; auth and validation; inventoryController. |
| **backend/routes/locationRoutes.js** | GET /, POST /, DELETE /:name; auth; locationController. |
| **backend/routes/categoryRoutes.js** | GET /, POST /, DELETE /:name; auth; categoryController. |
| **backend/routes/outboundRoutes.js** | GET / (list), GET /products, GET /availability, GET /:outbound_id, POST / (create FIFO outbound); auth and validation; outboundController. |
| **backend/controllers/authController.js** | login: findByEmail, bcrypt.compare, JWT sign, return { user, token }. register: create user, return token. |
| **backend/controllers/gateInController.js** | getGateIns, create, update; calls gateInModel. |
| **backend/controllers/shipmentController.js** | getShipments, create, update, delete; validates warehouse_location with Location model; calls shipmentModel. |
| **backend/controllers/inventoryController.js** | createInventory: validate location/category with Location/Category models, then Inventory.create. getInventory: Inventory.findAll. getDashboard: Inventory.getDashboardStats + Location list/count. update/delete: inventoryModel. |
| **backend/controllers/locationController.js** | getLocations, addLocation, deleteLocation; locationModel. |
| **backend/controllers/categoryController.js** | getCategories, addCategory, deleteCategory; categoryModel. |
| **backend/controllers/outboundController.js** | createOutbound (FIFO transaction + row locks), getOutbounds (paged list), getOutboundById (details), getOutboundProducts, getOutboundAvailability. |
| **backend/models/userModel.js** | findByEmail, create (with bcrypt hash); SQL on users table. |
| **backend/models/gateInModel.js** | create, findAll, findByGateInId, update; SQL on gate_in table. |
| **backend/models/shipmentModel.js** | create, findAll, findByShipmentId, update, delete; SQL on shipments table. |
| **backend/models/inventoryModel.js** | create, findAll (search, pagination), findById (inventory_id), update, delete, getDashboardStats (multiple queries for dashboard); SQL on inventory table. |
| **backend/models/locationModel.js** | findAll, findByName, create, delete, count; SQL on locations table. |
| **backend/models/categoryModel.js** | findAll, findByName, create, delete; SQL on categories table. |
| **backend/models/outboundModel.js** | FIFO outbound order creation with MySQL transactions + `SELECT ... FOR UPDATE`; inserts the outbound header first (so `outbound_items` FK can reference it), writes batch-level allocations into `outbound_items`, then updates header totals/JSON; also list/details + product/availability helpers. |

---

### Database

| File | Purpose |
|------|---------|
| **backend/db/schema.sql** | **Full schema:** CREATE DATABASE wms_db; CREATE TABLE users, gate_in, shipments, inventory, locations, categories, outbound, outbound_items; seed data for users, locations (e.g. LOC-001..LOC-050), categories, gate_in, shipments, inventory. Run once to set up DB. |
| **backend/db/run-sql-file.js** | CLI helper used by npm scripts (db:reset, db:seed, db:migrate:*). Applies a `.sql` file using DB connection info from `backend/.env`. Supports `--drop-database`. |
| **backend/db/applySqlFile.js** | Shared implementation for applying `.sql` files: reads file, optionally rewrites `USE wms_db` to match `DB_NAME`, and runs it with `multipleStatements`. |
| **backend/db/migrate-add-locations.sql** | For existing DBs: creates locations table and seeds default locations. |
| **backend/db/migrate-add-categories.sql** | For existing DBs: creates categories table, adds category column to inventory, seeds categories. |
| **backend/db/migrate-add-outbound-module.sql** | For existing DBs: adds outbound order columns + creates outbound_items allocation table. |
| **backend/db/migrate-enforce-keys-and-fks.sql** | For existing DBs: switches PKs to business keys where applicable and adds logical foreign keys (inventory/location/category; shipments/location; outbound_items/outbound+inventory). |
| **backend/db/autoMigrateOutbound.js** | Dev-friendly outbound auto-migration: checks if outbound tables/columns exist; if not, applies `migrate-add-outbound-module.sql`. Controlled by `WMS_AUTO_MIGRATE` (default: enabled when `NODE_ENV != production`). |

---

## 6. API Endpoints Summary

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | /api/health | No | Check if backend is running |
| POST | /api/auth/login | No | Login; returns { user, token } |
| POST | /api/auth/register | No | Register; returns { user, token } |
| GET | /api/gate-in | admin/staff | List gate-ins |
| POST | /api/gate-in | admin/staff | Create gate-in |
| PUT | /api/gate-in/:gate_in_id | admin/staff | Update gate-in |
| GET | /api/shipments | admin/staff | List shipments |
| POST | /api/shipments | admin/staff | Create shipment |
| GET | /api/inventory | admin/staff | List inventory (search, page, pageSize) |
| POST | /api/inventory | admin | Create inventory item |
| GET | /api/inventory/dashboard/summary | admin/staff | Dashboard stats and location list |
| PUT | /api/inventory/:inventory_id | admin | Update inventory |
| DELETE | /api/inventory/:inventory_id | admin | Delete inventory |
| GET | /api/outbound | admin/staff | List outbound orders (paged) |
| POST | /api/outbound | admin/staff | Create outbound order (FIFO deduction) |
| GET | /api/outbound/:outbound_id | admin/staff | Outbound order details + allocations |
| GET | /api/outbound/products | admin/staff | Product list for outbound form (with available qty) |
| GET | /api/outbound/availability | admin/staff | Batch-wise stock for product (FIFO order) |
| GET | /api/locations | admin/staff | List locations |
| POST | /api/locations | admin | Add location |
| DELETE | /api/locations/:name | admin | Delete location |
| GET | /api/categories | admin/staff | List categories |
| POST | /api/categories | admin | Add category |
| DELETE | /api/categories/:name | admin | Delete category |

---

## 7. Database Tables & Relationships

| Table | Purpose | Key relationships |
|-------|---------|--------------------|
| **users** | Login and roles (admin/staff) | - |
| **gate_in** | Inbound vehicle/supplier records | - |
| **shipments** | Inbound product lines | gate_in_id -> gate_in(gate_in_id); warehouse_location -> locations(name) |
| **inventory** | Current stock (product, qty, location, category, batch) | location -> locations(name); category -> categories(name) (category is nullable; ON DELETE SET NULL) |
| **outbound** | Outbound order headers (dispatch metadata + requested qty) | - |
| **outbound_items** | Batch-level FIFO deductions for each outbound order | outbound_id -> outbound(outbound_id); inventory_id -> inventory(inventory_id) |
| **locations** | Master list of valid warehouse locations | Primary key: name |
| **categories** | Master list of item categories | Primary key: name |

---

## Quick Reference: "Which file does what?"

- **API base URL and token for all requests:** `frontend/src/context/AuthContext.tsx`
- **Which URL shows which page:** `frontend/src/App.tsx` (Routes)
- **Dark mode and theme system:** `frontend/src/theme/colorMode.tsx` + `frontend/src/theme/buildTheme.ts`
- **Which API path is handled by which logic:** `backend/server.js` (mounts routes) + `backend/routes/*.js` (path -> controller)
- **Business logic and validation:** `backend/controllers/*.js`
- **Database access:** `backend/models/*.js` using `backend/config/db.js`
- **Database structure and seed data:** `backend/db/schema.sql`

This document covers the **complete workflow and architecture** of the WMS application from scratch to advance, and the **working of each file** in the project.

For a deeper, implementation-focused walkthrough (outbound FIFO transaction steps, DB auto-migration, and the frontend dark-mode theme system), see: `docs/DEVELOPER-GUIDE.md`.
