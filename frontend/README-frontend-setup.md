## Frontend Setup (WMS)

1. **Install dependencies**

   ```bash
   cd E:\WMS\frontend
   npm install
   ```

2. **Run frontend**

   ```bash
   npm run dev
   ```

   The app will start at `http://localhost:5173`.

3. **Login credentials (seeded)**

   - Admin: `admin@wms.local` / `Admin@123`
   - Staff: `staff@wms.local` / `Admin@123`

4. **Environment**

   The frontend is configured to call the backend at `http://localhost:5000/api`. Adjust `API_BASE`
   constants in the code if you change backend URL.


