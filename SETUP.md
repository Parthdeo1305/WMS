## WMS Full Stack Setup

### 1. Prerequisites

- Node.js 18+
- MySQL 8+

---

### 2. Backend Setup

From `E:\WMS`:

```bash
npm install
```

Create `.env` inside `backend`:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=wms_db
JWT_SECRET=super_secret_jwt_key
FRONTEND_ORIGIN=http://localhost:5173
```

Create DB and seed:

```bash
# Drops + recreates DB and seeds sample data (destructive)
npm run db:reset
```

If you already have the schema and just want to seed sample data without dropping/truncating (safe to rerun):

```bash
npm run db:seed
```

If `db:seed` fails with `Unknown column ...`, your DB is likely on the older numeric-id schema. Run:

```bash
npm run db:migrate:enforce
npm run db:migrate:outbound
npm run db:seed
```

Run backend:

```bash
npm run dev
```

Note: In non-production (`NODE_ENV != production`), the backend will automatically apply the outbound migration on startup if it detects missing outbound tables/columns. Set `WMS_AUTO_MIGRATE=false` to disable.

---

### 3. Frontend Setup

```bash
cd E:\WMS\frontend
npm install
npm run dev
```

Open `http://localhost:5173` in the browser.

Seeded logins:

- Admin: `admin@wms.local` / `Admin@123`
- Staff: `staff@wms.local` / `Admin@123`

---

### 4. Running the App

1. Start backend (`npm run dev` from project root).
2. Start frontend (`npm run dev` from `frontend`).
3. Log in as admin to manage inventory; staff has restricted permissions.


