# CloudPulse

CloudPulse is a MERN application for cloud incident and operations management.

## Phase 1 setup

Requirements: Node.js 20.19+ (or 22.12+) and npm, plus a reachable MongoDB instance. Node.js 24 LTS is suitable.

1. Install dependencies in separate terminals:

   ```powershell
   cd server
   npm install
   cd ..\client
   npm install
   ```

2. Configure the server environment:

   ```powershell
   cd ..\server
   Copy-Item .env.example .env
   ```

   Set `MONGODB_URI` in `server/.env` to your local or hosted MongoDB connection string. Do not commit this file. The example uses a local MongoDB URI and contains no credentials.

3. Start the Express API in one terminal:

   ```powershell
   cd server
   npm run dev
   ```

4. Start the React client in another terminal:

   ```powershell
   cd client
   npm run dev
   ```

   Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). Vite proxies `/api` to Express at `http://localhost:5000`.

The health endpoint is `GET http://localhost:5000/api/v1/health`. It returns `200` when MongoDB is connected and `503` if the database is not ready. Express stays available while MongoDB is disconnected, reports data requests as unavailable, and retries the database connection in the background. Connection errors do not print the connection string.

## Incident API

- `POST /api/v1/incidents` creates an incident.
- `GET /api/v1/incidents` lists incidents; supports `search`, `status`, `severity`, `environment`, `assigneeEmail`, `page`, `limit`, `sortBy`, and `order` query parameters.
- `GET /api/v1/incidents/:id` reads one incident.
- `PUT /api/v1/incidents/:id` replaces its editable fields.
- `PATCH /api/v1/incidents/:id` partially updates editable fields.
- `PATCH /api/v1/incidents/:id/status` changes status and maintains `resolvedAt`.
- `DELETE /api/v1/incidents/:id` permanently deletes an incident.
- `GET /api/v1/dashboard/stats` returns totals by status and severity plus recent incidents.

The dashboard reads live data from this API. When MongoDB is unavailable, the UI displays a connection error and retries instead of substituting sample data. The incident form validates required fields in the browser and the API validates them again before saving.

## Checks

```powershell
cd client
npm run build
npm run check
cd ..\server
npm run check
npm test
```

The frontend uses React, Vite, Tailwind CSS, and Lucide icons. The backend uses Express and Mongoose, with request validation and centralized error handling. No authentication is enabled in this assessment version.
