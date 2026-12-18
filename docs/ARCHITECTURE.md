# Architecture

## 1. Overview

PreFlight follows a client-server architecture
using the MERN technology stack.

## 2. Technology Stack

### Frontend
- React
- Vite
- React Router
- Axios
- Tailwind CSS 

### Backend
- Node.js
- Express.js
- Mongoose

### Database
- MongoDB Atlas

## 3. Application Structure

### Client Responsibilities
- Render user interfaces.
- Handle client-side routing.
- Communicate with backend APIs.

### Server Responsibilities
- Expose REST API endpoints.
- Validate incoming requests.
- Execute application logic.
- Communicate with MongoDB.

### Database Responsibilities
- Persist application data.
- Support data retrieval and updates.

## 4. Request Flow

1. User interacts with React frontend.
2. Frontend sends an HTTP request using Axios.
3. Express receives the request.
4. Middleware processes the request.
5. Application logic communicates with MongoDB.
6. Backend returns a JSON response.
7. Frontend updates the interface.

## 5. Error Handling Strategy

To be implemented.

## 6. Deployment Architecture

Planned:
- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas


# Architecture design

PreFlight uses a modular monolith: a React client, an Express API and MongoDB. Routes validate inputs, controllers delegate application logic to services, and Mongoose models handle persistence. Dependency traversal, scoring and fingerprinting should remain independently testable functions.

## Logical data model

```mermaid
erDiagram
 PROJECT ||--o{ COMPONENT : contains
 COMPONENT }o--o{ COMPONENT : depends_on
 COMPONENT ||--o{ RELEASE : targets
 COMPONENT ||--o{ INCIDENT : affects
 RELEASE ||--o{ INCIDENT : associated_with
```

| Entity | Proposed fields |
|---|---|
| Project | name, repositoryUrl, description |
| Component | projectId, name, type, ownerTeam, tier, dependsOn |
| Release | componentId, version, environment, status, riskSnapshot, checklist, logExcerpt, fingerprint |
| Incident | componentId, releaseId, title, severity, status, rootCause, fix, preventionCheck, fingerprint, timeline |

These are logical entities; the original design uses service/deployment collection names. Match physical schemas to the source code. MongoDB ObjectId references represent relationships; they do not enforce relational foreign-key constraints automatically.

## Dependency impact

If A depends on B, a release of B potentially affects A. Traverse reverse edges with a visited set, exclude the changed component from downstream counts and deduplicate affected nodes. Scope references to the same project. Reject self-dependencies and prevent deletion of referenced components.

## Risk scoring policy

| Signal | Points |
|---|---:|
| Each distinct downstream affected component | 10, capped at 30 |
| At least one critical component in affected set | 20 |
| Each incident on changed component in past 30 days | 10, capped at 30 |
| Previous release failed or rolled back | 20 |
| At least one affected component has an open incident | 30 |

Score = min(100, sum of points). Low: 0–29; medium: 30–59; high: 60–100. Store the score and reasons as a snapshot on the release record.

Example: two downstream components (20), one critical downstream component (20), one recent incident (10), and a failed last release (20) produce 70, high risk.

## Prevention checklist lifecycle

At cold start, use baseline checks appropriate to the release, such as configuration and smoke-test verification. This baseline policy is a proposed default. When an incident is resolved, require root cause, fix and at least one prevention action. On a later release, retrieve relevant resolved incidents, merge their prevention actions with baseline checks, deduplicate, and store a release-specific checklist snapshot. Keep source incident references where possible. Do not mark a check as passed merely because it exists.

## Release gating and safety

High-risk release progression requires all required checklist items completed and a non-empty override reason. Validate this on the backend. Restrict status transitions and log length. Mask sensitive values before persistence. Application gating does not itself block external deployments; a CI integration would need to enforce the decision.