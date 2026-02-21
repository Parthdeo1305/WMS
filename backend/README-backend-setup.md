## Backend Setup (WMS)

1. **Install dependencies**

   ```bash
   cd E:\WMS
   npm install
   ```

2. **Configure environment**

   Create a `.env` file in the `backend` folder:

   ```env
   PORT=5000
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_mysql_password
   DB_NAME=wms_db
   JWT_SECRET=super_secret_jwt_key
   FRONTEND_ORIGIN=http://localhost:5173
   ```

3. **Create database and seed data**

   - Open MySQL client (Workbench / CLI) and run:

   ```sql
   SOURCE E:/WMS/backend/db/schema.sql;
   ```

4. **Run backend**

   ```bash
   npm run dev
   ```

   API will be available at `http://localhost:5000/api`.


