# API Documentation

## Base URL

Local: http://localhost:5000

## Health Check

### GET /api/health

Checks the availability of the backend
and database connection.

### Successful Response

HTTP 200

{
  "status": "ok",
  "database": "connected"
}

### Database Unavailable

HTTP 503

The response should not expose internal
connection errors or database credentials.


# Release API
All paths under /api; JSON success {data: release} or list. IDs must be 24-character hex ObjectIds. Invalid inputs 400, missing project/component/release/check 404, gate/lifecycle conflicts 409. Create returns 201, other successes 200.

| Method | Path | Body |
|---|---|---|
| POST | /projects/:projectId/releases/check | componentId, version, environment, changeSummary (optional) |
| GET | /projects/:projectId/releases | none |
| GET | /releases/:releaseId | none |
| PATCH | /releases/:releaseId/checklist/:itemId | {completed: true} |
| POST | /releases/:releaseId/approve | {overrideReason: "..."} optional except high risk |
| PATCH | /releases/:releaseId/outcome | {status: "succeeded"} or failed/rolled_back |

# REST API design

This reference follows the original service/deployment route naming. Reconcile paths, payloads and response formats with the actual Express router before publishing as an executable API reference.

| Method | Path | Responsibility |
|---|---|---|
| GET, POST | `/api/services` | List and register services |
| PATCH, DELETE | `/api/services/:id` | Update or remove service |
| POST | `/api/deployments/check` | Create release risk assessment and checklist |
| PATCH | `/api/deployments/:id/checklist/:itemId` | Update checklist item |
| PATCH | `/api/deployments/:id/outcome` | Proceed, succeed, fail or roll back |
| GET, POST | `/api/incidents` | List and record incidents |
| PATCH | `/api/incidents/:id` | Update or resolve incident |
| GET | `/api/dashboard` | Summary and recent releases |



## Validation contract

Validate identifiers, required fields, status transitions and cross-project references. Reject self-dependencies and deletion of referenced components. Require root cause, fix and prevention action before incident resolution. Return consistent error responses. Do not expose stack traces or secrets in public environments.