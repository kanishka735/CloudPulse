# CloudPulse

CloudPulse is a cloud incident and operations management system for development and operations teams. It provides one place to report service incidents, assign responsibility, track severity and status, and review current operational activity.

**GitHub repository:** [kanishka735/CloudPulse](https://github.com/kanishka735/CloudPulse)

## Problem statement

Incident information often ends up spread across chat, tickets, and service dashboards. CloudPulse keeps reports and their ownership in a searchable incident register, with a dashboard that summarizes live database records.

## Features

- Report incidents with service, environment, severity, description, and reporter contact.
- Assign an incident to a contact and update its severity or details.
- Track incidents as Open, Investigating, or Resolved. Reopening an incident clears its resolved timestamp.
- View incident details and permanently delete incidents with confirmation.
- Search by text and filter by status, severity, environment, and assignee email.
- Browse a paginated incident list and view dashboard totals by status and severity.
- Show loading, empty, validation, API, and disconnected-database states.
- Retry MongoDB connection in the background while the API remains available for health checks.

## Technology

- React 19, Vite, Tailwind CSS, Lucide icons
- Node.js, Express 5, Mongoose 9, MongoDB
- Helmet, restricted CORS, and an API request limit

## Architecture

The browser calls the Express JSON API. Express validates input, applies incident lifecycle rules, and calls Mongoose services. MongoDB is only accessed by the server; the browser never receives the connection string.

```text
client/src/
  App.jsx                 Dashboard state and navigation
  components/             Incident form, table, detail, badges
  services/incidentApi.js Shared HTTP client for API requests
  utils/formatDate.js     Shared date formatting
server/src/
  app.js                  Express middleware and route mounting
  server.js               Startup, connection retry, graceful shutdown
  config/                 Environment and Mongoose connection
  models/                 Incident schema and indexes
  routes/                 Health, incident, dashboard endpoints
  controllers/            HTTP input/output handling
  services/               Incident operations and statistics aggregation
  validators/             Request body and query validation
  middleware/             Database readiness, 404, and error handling
  utils/                  Shared API error and async handler
server/tests/
  api.test.js             API behavior without MongoDB
  atlas.e2e.test.js       Opt-in real-database API integration test
docs/screenshots/         Supplied CodeZero evidence and application captures
```

## Prerequisites

- Node.js 20.19+ and npm
- A reachable MongoDB instance or MongoDB Atlas cluster
- For Atlas: a database user and an IP access-list entry for the machine running the API

## Installation and configuration

Install dependencies in separate PowerShell terminals:

```powershell
cd E:\Projects\CloudPulse\server
npm install
Copy-Item .env.example .env
```

Edit `server/.env` locally. The checked-in example contains placeholders/local defaults only; never commit `server/.env`.

```dotenv
PORT=5000
MONGODB_URI=mongodb+srv://<database-user>:<url-encoded-password>@<cluster-host>/cloudpulse?retryWrites=true&w=majority&authSource=admin
FRONTEND_ORIGIN=http://localhost:5173
```

`MONGODB_URI` is required. `PORT` defaults to `5000`. `FRONTEND_ORIGIN` defaults to `http://localhost:5173`; development also allows `http://127.0.0.1:5173`. `NODE_ENV` is optional. Use the exact connection string supplied by Atlas and URL-encode reserved characters in the password.

Install and start the client in a second terminal:

```powershell
cd E:\Projects\CloudPulse\client
npm install
npm run dev
```

Start the API in another terminal:

```powershell
cd E:\Projects\CloudPulse\server
npm run dev
```

Open the Vite URL printed in the client terminal (normally `http://localhost:5173`). Vite proxies `/api` requests to Express on port `5000`.

## API overview

Base path: `/api/v1`. Request and response bodies use JSON.

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/health` | API and MongoDB readiness |
| `GET` | `/dashboard/stats` | Total, status/severity counts, and recent incidents |
| `POST` | `/incidents` | Create an incident |
| `GET` | `/incidents` | Search, filter, sort, and paginate incidents |
| `GET` | `/incidents/:id` | Read incident details |
| `PUT` | `/incidents/:id` | Replace editable incident fields |
| `PATCH` | `/incidents/:id` | Partially update editable fields |
| `PATCH` | `/incidents/:id/status` | Change status and maintain `resolvedAt` |
| `DELETE` | `/incidents/:id` | Permanently delete an incident |

Incident list query parameters include `search`, `status`, `severity`, `environment`, `assigneeEmail`, `page`, `limit`, `sortBy`, and `order`. The API returns `400` for invalid input, `404` when an incident is missing, and `503` when MongoDB is unavailable.

## Testing

Run the frontend production build and backend tests:

```powershell
cd E:\Projects\CloudPulse\client
npm run build
npm run check

cd E:\Projects\CloudPulse\server
npm run check
npm test
```

The standard API tests do not require MongoDB. The real Atlas test is opt-in and creates two uniquely marked temporary incidents through the API, checks CRUD, filtering, pagination, validation, and statistics, and deletes only those two records during cleanup:

```powershell
cd E:\Projects\CloudPulse\server
$env:RUN_ATLAS_E2E = 'true'
npm test
$testExitCode = $LASTEXITCODE
Remove-Item Env:RUN_ATLAS_E2E
exit $testExitCode
```

If Atlas is unavailable, the integration test fails at connection setup; it does not report database-backed behavior as verified.

### Verification run for this submission

- Frontend `npm run check` and `npm run build`: passed (Vite production build completed).
- Backend `npm run check`: passed.
- Backend `npm test`: 7 passed, 1 skipped, 0 failed. The skipped test is the opt-in Atlas integration suite.
- During demo-data preparation, the live health endpoint reported MongoDB connected. Four incidents with the `CP-DEMO-20261220-4F8C` prefix were created through the validated API and retained. The API listing returned all four; severity/status filters returned the expected records; dashboard totals matched the created records (2 Open, 1 Investigating, 1 Resolved; one incident at each severity). The standalone Atlas integration test was not rerun in this session.

## Screenshots

Application screenshots captured from the running CloudPulse browser with live Atlas data:

![CloudPulse dashboard with populated KPI cards and analytics](docs/screenshots/dashboard-overview.png)

![CloudPulse incident register with four demo incidents](docs/screenshots/incident-list.png)

![CloudPulse create incident form](docs/screenshots/create-incident-form.png)

![CloudPulse incident details for a resolved demo incident](docs/screenshots/incident-details.png)

The following CodeZero screenshots were supplied from the project conversation:

![CodeZero Activity 1 and P2 verification screenshot](docs/screenshots/codezero-activity-1.png)

![CodeZero backend security improvement plan; this is a plan, not proof that every item was completed](docs/screenshots/codezero-security-review.png)

## AI-Assisted Development Using CodeZero

CodeZero was used for the initial architecture review and the genuine P2 code-quality changes. The visible review request was to review the existing CloudPulse project. The follow-up P2 work covered a shared `formatDate` utility, pagination corrections, removal of the unused `getIncidentId` helper, and removal of unnecessary `.gitkeep` files. The supplied Activity 1 screenshot shows CodeZero’s reported build and test results at that time; those are historical CodeZero results, not the final verification results in this README.

The supplied security-review image shows a proposed improvement plan, including Helmet, restricted CORS, and validation review. It is included as context only and is not presented as proof that each item in the plan was implemented by CodeZero. The developer independently ran the current checks listed above. Subsequent verification and fixes performed by Codex, including health-route and middleware test updates, are not claimed as CodeZero work.

## Limitations and future improvements

- The assessment version has no authentication or role-based access control.
- Reporter and assignee are contact details, not managed user accounts.
- Deletion is permanent and there is no audit trail for incident changes.
- Future work could add authentication, managed teams, change history, and notification integrations.
