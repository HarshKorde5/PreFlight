# Stage 3 testing

## Executed in the audit environment

Node 22.16.0 native assertions: 504 combinations (affected 0–8, incidents 0–6, all eight boolean combinations), six exact classifier boundaries, and three graph assertions (cycle, overlapping shortest paths, reverse direction) passed. See `server/scripts/verify-engines.mjs` for reproducible checks.

## Vitest suite

Run `cd server`, `npm ci`, `npm test`. Existing eight graph cases retained; two regression cases added. Risk tests cover individual rules, caps, zero, exact classifier boundaries, isolated critical target, deterministic results, and invalid inputs. Vitest execution not verified: dependency installation timed out in the audit environment. No API/database/frontend tests executed.

Manual checks: 10+20+10+20=60 high; 20+30=50 medium; 30+20+30+20+30=130 raw, capped 100 high. For A depends on B and B depends on A, start visited={A}; discover B at depth 1; skip already visited A; affected=[B], dependency points=10.

Deferred: 30-day incident cutoff, latest completed release selection, project scoping and target/scope query integration. Models and service do not yet exist. Registry fixes remain separate.
