# Running the WMS Backend

## Important: run from project root

Start the backend from the **project root** (`E:\WMS`), not from inside the `backend` folder:

```bash
cd E:\WMS
npm run dev
```

You should see:

- `WMS backend running on port 5000`
- The process must **keep running** (no "clean exit" right after). Leave this terminal open.

## Check that the API is reachable

In your browser, open:

**http://localhost:5000/api/health**

- If you see `{"status":"ok","message":"WMS API running"}` → backend is running; try logging in again.
- If the page does not load → the backend is not listening. Start it from `E:\WMS` as above and try again.

## Two terminals

1. **Terminal 1 – Backend:** `cd E:\WMS` → `npm run dev` (leave running).
2. **Terminal 2 – Frontend:** `cd E:\WMS\frontend` → `npm run dev`.

Then open the app in the browser and log in (e.g. `admin@wms.local` / `Admin@123`).

## If Gate-In / Shipments / Inventory show "No records"

Your DB tables are likely empty. Seed sample data without dropping/truncating:

```bash
cd E:\WMS
npm run db:seed
```
