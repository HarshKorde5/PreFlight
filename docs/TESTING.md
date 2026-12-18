# Stage 3 testing

## Executed in the audit environment

Node 22.16.0 native assertions: 504 combinations (affected 0–8, incidents 0–6, all eight boolean combinations), six exact classifier boundaries, and three graph assertions (cycle, overlapping shortest paths, reverse direction) passed. See `server/scripts/verify-engines.mjs` for reproducible checks.

## Vitest suite

Run `cd server`, `npm ci`, `npm test`. Existing eight graph cases retained; two regression cases added. Risk tests cover individual rules, caps, zero, exact classifier boundaries, isolated critical target, deterministic results, and invalid inputs. Vitest execution not verified: dependency installation timed out in the audit environment. No API/database/frontend tests executed.

Manual checks: 10+20+10+20=60 high; 20+30=50 medium; 30+20+30+20+30=130 raw, capped 100 high. For A depends on B and B depends on A, start visited={A}; discover B at depth 1; skip already visited A; affected=[B], dependency points=10.

Deferred: 30-day incident cutoff, latest completed release selection, project scoping and target/scope query integration. Models and service do not yet exist. Registry fixes remain separate.


# Test scenarios

These are acceptance criteria, not reported test results. Record the actual results after execution.

| Scenario | Expected result |
|---|---|
| No dependencies or incident signals | Score 0 under the defined policy |
| Chain of reverse dependencies | All downstream components found exactly once |
| Diamond dependency graph | Shared downstream node counted once |
| Dependency cycle | Traversal terminates |
| Four downstream components | Dependency contribution capped at 30 |
| All risk signals present | Total capped at 100 |
| Scores 29, 30, 59, 60 | Low, medium, medium, high |
| Incident older than 30 days | No recent-incident contribution |
| High-risk release with unchecked items | Progression rejected |
| High-risk release without override reason | Progression rejected |
| Resolve incident without prevention action | Resolution rejected |
| Subsequent release after incident resolution | Relevant prevention action appears |
| Invalid ObjectId or missing required field | Controlled validation error |
| Cross-project component reference | Rejected |
| Delete referenced component | Rejected |
| Log contains a synthetic secret | Secret masked before persistence |

Use unit tests for pure scoring, graph and fingerprint functions; API integration tests for validation and persistence; and manual UI testing for the complete release-to-incident-to-checklist workflow. Use an isolated test database, not production data.