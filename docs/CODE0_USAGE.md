
# Code0 Usage Documentation

## 1. Overview

Code0 (Frigga Cloud) is the designated AI-assisted development extension used during the development of PreFlight.

It is integrated into Visual Studio Code to assist with repository understanding, architecture analysis, code review and development activities.

This document records Code0 configuration, usage activities, findings and independent verification.

## 2. Tool Configuration

| Item | Details |
|---|---|
| Tool | Code0 |
| Provider | Frigga Cloud |
| IDE | Visual Studio Code |
| Repository | PreFlight |
| Repository Access | Configured |
| Authentication | Completed |
| Extension Setup | Completed |



# Stage-0: Repository Understanding and Architecture Verification

### Objective

Analyze the PreFlight repository structure and understand the responsibilities of the frontend, backend, database configuration and application entry points.

The objective is to verify whether the existing project structure follows the intended architecture and identify potential configuration or architectural problems.

### Tool Used

Code0 – Frigga Cloud

### Prompt Used

Analyze the current PreFlight repository structure. Explain the responsibilities of the React frontend, Express application, HTTP server entry point, database configuration and error middleware.

Trace a request from the frontend API client to the backend health endpoint and MongoDB connection.

Identify architectural or configuration problems. Do not modify files until I review your findings.

### Code0 Findings

```
Repository structure
client/ is a React 19 app served and built with Vite. Its entry point, main.jsx, mounts App into the page. The current App.jsx is still the Vite starter screen. Although Axios and React Router are dependencies, I found no API client, route setup, or request to the backend in the client source.
server/src/app.js creates the Express application, configures CORS for CLIENT_URL (defaulting to http://localhost:5173), parses JSON bodies up to 100 KB, and defines GET /api/health.
server/src/server.js is the HTTP server entry point. It loads dotenv, connects to MongoDB, and only then calls app.listen. A connection/startup error is logged and causes exit with status 1.
server/src/config/db.js calls mongoose.connect(process.env.MONGODB_URI) and logs the connected host.
Error middleware: there is no Express error-handling middleware in the current server source. The startup try/catch handles database connection/startup errors, but it does not handle errors from HTTP requests.
Request and database flow
There is no implemented frontend-to-backend request flow yet. The frontend does not call the health endpoint. If a client sends GET /api/health directly, it reaches the Express route and receives HTTP 200 with { success: true, message: "PreFlight is running" }. MongoDB connects earlier, during server startup; the health handler itself does not query the database or report its connection state. The HTTP listener is not opened if the initial database connection fails.

Architectural and configuration issues
The requested frontend API-client-to-health trace cannot be followed in code because no API client is present in client/src; Axios is only listed as a dependency.
The health endpoint reports the application as running but does not check database readiness. Since startup waits for MongoDB before listening, it indicates the server is accepting traffic, but it does not independently verify the database after startup.
There is no Express error middleware, so route or middleware errors lack a centralized response/logging policy.
.env.example uses placeholders such as PORT=port_number and MONGODB_URI=mongodb_uri; those are not directly usable configuration values. server.js defaults the port to 5000, but MongoDB URI has no fallback or explicit validation.
The README contains only the product description and does not document how to run the client and server or configure their connection.
These findings are from the files in the working tree. git status and git diff showed no uncommitted changes. I made no modifications.
```

## 5. Evidence and Screenshots

Screenshots documenting Code0 configuration and development activities are maintained in:

`docs/evidence/code0/`

![Map exploration screenshot](/docs/evidence/code0/cz_01.png)

## 6. Responsible AI Usage

Code0 is used as a development assistance tool rather than an autonomous replacement for developer decision-making.

The following practices are followed:

- AI-generated suggestions are reviewed before implementation.
- Architectural recommendations are independently verified.
- No AI-generated code is accepted without understanding its purpose.
- Sensitive credentials and environment variables are not shared.
- AI-assisted changes are tested before being committed.
- Final technical decisions remain under developer control.

## 7. Conclusion

Code0 has been successfully installed, authenticated and configured in the PreFlight development environment.

It is being used to support repository understanding and architecture verification.

The findings, accepted recommendations, rejected recommendations and independent verification results will be documented as the architecture review activity progresses.



## Stage 1 — Project and Component Registry

### Objective

Review the Project and Component Mongoose models and their Express APIs to identify data integrity issues and improve validation of ObjectId references and component dependencies.

### Prompt Used

> Review the Project and Component Mongoose models and their Express APIs.
>
> Help implement validation for ObjectId references, project existence, duplicate component names, self-dependencies and cross-project dependencies.
>
> Explain why Mongoose references alone do not enforce referential integrity. Identify edge cases and propose API tests. Keep the implementation consistent with the existing controller-service architecture.

### AI Response Summary

Code0 reviewed the existing Mongoose models, Express routes, Zod schemas, and component service.

The review identified the following existing responsibilities:

**Project Model**
- Stores project name, description, and repository URL.
- Validates field types and HTTP/HTTPS repository URLs.
- Does not enforce unique project names.

**Component Model**
- Stores `projectId` and `dependsOn` as ObjectId references.
- Enforces required fields and enum values.
- Uses a compound unique index on `{ projectId, name }`.
- Component names are trimmed but remain case-sensitive.

**Express APIs**
- Project APIs support create, list, get, and update.
- Component APIs support nested creation/listing and individual get, update, and delete operations.
- Zod validates route parameters and request bodies.
- Project deletion is not implemented.

**Component Service**
- Verifies parent project existence.
- Checks dependency IDs for duplicates.
- Validates dependency existence and project ownership.
- Prevents direct self-dependencies during updates.
- Blocks deletion when components, releases, or incidents reference a component.

### Key Technical Findings

#### 1. Mongoose References and Referential Integrity

Mongoose `ref` and `populate()` provide document-reference functionality but do not enforce foreign-key constraints.

MongoDB does not automatically prevent:

- Deleted projects leaving orphaned component references.
- Deleted components leaving dependency references.
- Components referencing dependencies from another project.
- Concurrent requests creating duplicate component names.
- Referenced components being deleted or moved.

Application-level service validation is therefore necessary.

#### 2. Identified Edge Cases

- Invalid or malformed ObjectIds.
- Missing parent projects.
- Missing dependency components.
- Duplicate dependency IDs.
- Duplicate component names.
- Case-sensitive duplicate names.
- Direct self-dependencies.
- Indirect dependency cycles.
- Concurrent dependency creation and deletion.
- Concurrent duplicate-name creation.
- Component deletion while referenced.
- Attempts to change a component's project through update requests.

### Proposed Improvements

Code0 recommended maintaining the existing controller-service architecture.

Recommended changes:

1. Add shared ObjectId validation and status helpers.
2. Validate project existence during component creation and listing.
3. Validate component existence during get, update, and delete.
4. Check duplicate component names before creation and updates.
5. Keep the compound unique index for database-level race protection.
6. Validate dependency existence in a single database query.
7. Reject duplicate dependency IDs.
8. Reject self-dependencies.
9. Detect indirect dependency cycles through graph traversal.
10. Preserve project ownership restrictions.
11. Return appropriate HTTP status codes.
12. Protect deletion when component references exist.

### API Testing Recommendations

The following integration test cases were identified:

| Scenario | Expected Status |
|---|---|
| Create component with valid project and dependencies | 201 |
| Invalid project ObjectId | 400 |
| Invalid component ObjectId | 400 |
| Missing project | 404 |
| Missing dependency | 400 |
| Cross-project dependency | 400 |
| Duplicate dependency IDs | 400 |
| Self-dependency | 400 |
| Indirect dependency cycle | 400 |
| Duplicate component name in same project | 409 |
| Same component name in another project | 201 |
| Update with valid dependencies | 200 |
| Attempt to change projectId | 400 |
| Delete referenced component | 409 |
| Delete unreferenced component | 200 |
| Unknown component | 404 |

### Testing Tools

The existing project testing environment includes:

- Vitest
- Supertest
- mongodb-memory-server

These tools can be used for API integration testing against Express and Mongoose.

### Additional Exploration — Maps

During Stage 1, map-related functionality was also explored.

Map screenshots can be attached to this documentation as supplementary evidence of the exploration.

**Attachments:**
![Map exploration screenshot](/docs/evidence/code0/cz_02.png)
### Conclusion

Code0 was used as an AI-assisted development and code-review tool to examine the Project and Component registry architecture.

The review highlighted the distinction between Mongoose document references and actual referential integrity, identified dependency validation edge cases, and proposed improvements to service-level validation and API testing.

The recommendations provide a foundation for maintaining consistent project-component relationships as PreFlight expands into release and incident management.

### Development Record

- Project: PreFlight
- Stage: 1 — Project and Component Registry
- Branch: `feature/project-registry`
- AI tool: Code0
- Activity: Data modeling review, API validation analysis, edge-case identification, testing recommendations
- Documentation status: Recorded

## Stage 3 — Code0 activity 3

```
Review the existing PreFlight graph and risk engines:

- server/src/engines/graph.engine.js
- server/src/engines/risk.engine.js
- server/src/engines/graph.engine.test.js
- server/src/engines/risk.engine.test.js

Review the existing Vitest tests and identify missing or incorrect test cases covering:

1. Reverse dependency direction.
2. Transitive dependency impact.
3. Duplicate dependency paths.
4. Circular dependencies and target exclusion.
5. Exact risk threshold boundaries.
6. Individual risk signal caps.
7. Maximum total score of 100.
8. Preservation of raw reason points when the total exceeds 100.
9. Invalid input handling.
10. An isolated critical target with an open incident.

Explain the expected output of each suggested test and identify incorrect assumptions in the current implementation.

Do not change the agreed scoring weights, graph traversal algorithm or application architecture.

Do not introduce database queries into the risk engine. Historical incident filtering and previous release selection belong to the service layer.

Propose focused changes only. Explain them before modifying any files.
```

![Map exploration screenshot](/docs/evidence/code0/cz_03.png)
