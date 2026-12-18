
# Technical Decisions

This document records the major technical and architectural decisions made during the development of PreFlight.

It explains the selected technologies, architectural approaches and the reasoning behind each decision.

## Decision 1: MERN Stack

**Decision:** Use MongoDB, Express.js, React and Node.js.

**Reason:**
- Provides a consistent JavaScript-based development stack.
- Simplifies communication between frontend and backend.
- Offers flexibility for building full-stack web applications.
- Provides a well-established ecosystem of libraries and tools.

**Status:** Accepted.

## Decision 2: React with Vite

**Decision:** Use React for the frontend and Vite as the development and build tool.

**Reason:**
- React supports component-based UI development.
- Vite provides a fast development server.
- Vite offers an efficient production build process.
- The combination provides a lightweight frontend development environment.

**Status:** Accepted.

## Decision 3: Express.js Backend

**Decision:** Use Express.js with Node.js to implement the backend REST API.

**Reason:**
- Express provides a lightweight server framework.
- Middleware support simplifies request processing.
- Routing allows API endpoints to be organized logically.
- It integrates directly with the Node.js ecosystem.

**Status:** Accepted.

## Decision 4: MongoDB Atlas

**Decision:** Use MongoDB Atlas as the database hosting solution.

**Reason:**
- Provides managed cloud-hosted MongoDB infrastructure.
- Makes the database accessible independently of the local development machine.
- Supports connectivity from backend development and deployment environments.
- Reduces the need to maintain a self-hosted database server.

**Implementation:**
- MongoDB Atlas project configured.
- Database deployment created.
- Database user configured.
- Network access configured.
- Backend connection string configured through environment variables.

**Status:** Implemented.

## Decision 5: Mongoose

**Decision:** Use Mongoose as the Object Data Modeling (ODM) library for MongoDB.

**Reason:**
- Provides schema-based data modelling.
- Simplifies database operations.
- Supports model-based interaction with MongoDB.
- Integrates with Express.js and Node.js.

**Status:** Accepted.

## Decision 6: Environment Variables

**Decision:** Use environment variables for application configuration and sensitive information.

**Reason:**
- Separates configuration from application source code.
- Prevents database credentials from being hardcoded.
- Supports different development and production environments.
- Simplifies deployment configuration.

**Environment variables:**

| Variable | Purpose |
|---|---|
| PORT | Backend server port |
| MONGODB_URI | MongoDB Atlas connection string |
| CLIENT_ORIGIN | Allowed frontend origin |
| NODE_ENV | Application environment |

Actual credentials are stored in private environment files and must never be committed to GitHub.

**Status:** Implemented.

## Decision 7: Modular Monolithic Architecture

**Decision:** Follow a modular monolithic architecture rather than a microservices architecture.

**Reason:**
- Keeps application development and deployment manageable.
- Separates responsibilities into logical modules.
- Avoids unnecessary infrastructure complexity.
- Allows the application to evolve without introducing distributed system overhead prematurely.

**Status:** Accepted.

## Decision 8: JavaScript

**Decision:** Use JavaScript for both frontend and backend development.

**Reason:**
- Maintains a consistent programming language throughout the application.
- Reduces context switching.
- Simplifies sharing development knowledge across the frontend and backend.
- Provides access to the Node.js and React ecosystems.

**Status:** Accepted.

## Decision 9: Git and GitHub Workflow

**Decision:** Use Git for version control and GitHub for repository hosting.

Development follows a feature-branch workflow.

**Branching approach:**
- `main`: Stable project baseline.
- `feature/*`: New functionality and development tasks.
- Changes are committed using descriptive commit messages.

**Reason:**
- Keeps development work organized.
- Isolates individual features.
- Makes changes easier to review.
- Provides a history of project development.

**Status:** Implemented.

## Decision 10: AI-Assisted Development with Code0

**Decision:** Use Code0 (Frigga Cloud) as the designated AI development extension in Visual Studio Code.

**Reason:**
- Supports repository understanding.
- Helps review application architecture.
- Assists with identifying potential implementation issues.
- Supports development analysis and code review.

AI-generated recommendations are reviewed and independently verified before being accepted.

Actual usage, prompts, findings and verification evidence are maintained in `docs/CODE0_USAGE.md`.

**Status:** Installed, authenticated and configured successfully. Architecture review and activity documentation pending.

## Decision 11: Centralized Error Handling

**Decision:** Use a centralized error-handling approach throughout the Express backend.

**Planned implementation:**
- Custom `AppError` class.
- Zod request validation middleware.
- Not-found middleware.
- Centralized error-handling middleware.
- Consistent JSON error response structure.

**Reason:**
- Avoids inconsistent error responses.
- Separates error handling from business logic.
- Improves API maintainability.
- Provides appropriate HTTP status codes.
- Prevents sensitive internal errors from being exposed to API clients.

**Status:** Planned; implementation pending.

## Decision 12: Cloud Deployment Strategy

**Decision:** Use separate managed platforms for frontend, backend and database hosting.

| Component | Platform | Status |
|---|---|---|
| Frontend | Vercel | Pending |
| Backend | Render | Pending |
| Database | MongoDB Atlas | Configured |

**Reason:**
- Separates frontend and backend deployment responsibilities.
- Uses managed hosting infrastructure.
- Allows independent deployment of application components.
- Supports a scalable deployment approach.

**Status:** Partially implemented.

## Decision Review

These decisions establish the initial technical and architectural baseline for PreFlight.

Decisions may be revised as project requirements evolve. Any significant change should be documented with its rationale and implementation status.


# Decisions stage 4

- Stable checklist keys instead of autogenerated subdocument IDs; provenance retained after deduplication.
- Reuse Stage 3 engines via adapter, not competing implementation.
- Conservative topology/risk/check hash detects changes; assessment timestamp omitted from hash. Deterministic reason order required; no global transaction. Previous terminal release scoped to same environment.
- Stage 5 handles logs/incident lifecycle; no storage of unsanitized logs in Stage 4.
- No new dependencies, CI gate or automatic discovery.
