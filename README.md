# PreFlight

**Every past failure becomes a safeguard for the next release.**

PreFlight is a MERN-stack application designed to help developers assess release risk, understand dependency impact and turn incident learnings into preventive deployment checks.

## Problem statement

Service dependencies and incident knowledge are often scattered across code, logs and postmortems. PreFlight brings these together into a release-readiness workflow that answers two questions: what could this release break, and has it broken before?

## Functional design

- **Project and component management:** organize applications, services, modules, databases and integrations within project boundaries.
- **Dependency impact analysis:** traverse reverse dependencies to identify directly and indirectly affected components.
- **Release risk assessment:** calculate an explainable risk score using dependency impact, criticality, incident history and previous release outcomes.
- **Prevention checklists:** combine applicable baseline checks with prevention actions recorded during incident resolution.
- **Release gating:** require completed checks and a written override reason for high-risk releases.
- **Incident management:** associate incidents with components and releases, record root causes, fixes and prevention actions.
- **Log fingerprinting:** normalize and classify failure logs to help identify recurring failures.
- **Dashboard:** surface release history, risk levels and incident information.

## Core workflow

```mermaid
flowchart LR
    A[Register project and components] --> B[Map dependencies]
    B --> C[Assess release risk]
    C --> D[Review prevention checklist]
    D --> E[Record release outcome]
    E -->|Failure| F[Log incident]
    F --> G[Resolve and record prevention action]
    G --> C
    E -->|Success| H[Release history]
```

On the first release, baseline checks and known dependency information provide context. Subsequent releases can incorporate prevention actions from resolved incidents. The human records the prevention action; the release service assembles relevant actions into the checklist automatically.

## Technology and architecture design

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Validation | Zod |
| Testing | Vitest, Supertest |
| Deployment targets | Vercel, Render, MongoDB Atlas |
| AI development assistance | Code0 VS Code extension |

```mermaid
flowchart TD
    UI[React frontend] -->|HTTP JSON| API[Express routes and validation]
    API --> C[Controllers]
    C --> S[Release and incident services]
    S --> G[Dependency analysis]
    S --> R[Risk scoring]
    S --> F[Log fingerprinting]
    S --> M[Mongoose models]
    M --> DB[(MongoDB)]
```

See [Architecture](docs/ARCHITECTURE.md) for data relationships and scoring rules, and [API design](/docs/API.md) for endpoint responsibilities.

## Local setup

Prerequisites: Node.js compatible with the package manifests, npm, Git and a MongoDB database.

The following commands assume separate `client` and `server` npm packages. Use the scripts and environment variable names in the repository's actual configuration.

```bash
git clone https://github.com/YOUR_USERNAME/preflight.git
cd preflight
cd server
npm install
```

Create `server/.env` using `server/.env.example` as a reference. Provide your own MongoDB connection string. Never commit the actual `.env` file.

Start the backend:

```bash
npm run dev
```

In a second terminal, from the repository root:

```bash
cd client
npm install
npm run dev
```

Open the URL printed by Vite. Configure the frontend API base URL to point to the backend. See each package's `package.json` for supported commands.

## AI development experience — Code0

Code0 is the AI development tool specified by the Frigga Cloud assessment. The [Code0 activity record](/docs/CODE0_USAGE.md) provides a structure for documenting specific assistance, independent verification and outcomes.

## Testing

See the [testing guide](/docs/TESTING.md) for risk calculation, dependency traversal, release gating and incident-resolution scenarios. Run the test scripts defined in the relevant package manifests.

## Design limitations

- Component and dependency registration is manual; automatic repository discovery is outside the core design.
- Risk weights are heuristic, not statistically calibrated failure probabilities.
- Log matching is pattern-based and unfamiliar failures may be classified as unknown.
- Secret masking is best effort; do not submit production credentials or sensitive logs.
- Application-level release gating is advisory unless connected to an actual deployment pipeline.
- A public demo without authentication must use disposable, non-sensitive data.

## Author

Harsh Munjaji Korde