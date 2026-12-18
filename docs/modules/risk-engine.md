# Risk engine

`server/src/engines/risk.engine.js` exports `calculateRisk` and `getRiskLevel`.

All five inputs are required. Counts must be nonnegative safe integers and flags must be booleans; invalid inputs throw TypeError. The caller supplies distinct affected dependents (excluding target), recent incidents on target, and flags for high criticality and open incidents in target plus affected dependents. Previous failure means the latest completed release for the target failed or rolled back.

| Signal | Points |
|---|---:|
| Affected dependents | 10 each, max 30 |
| Critical component in scope | 20 |
| Recent target incidents | 10 each, max 30 |
| Previous failure | 20 |
| Open incident in scope | 30 |

Returns `{score, level, reasons}`. Reasons contain `code`, `points`, `message` for positive contributions only, in rule order. Raw reason points may sum to 130; final score caps at 100. Low 0–29, medium 30–59, high 60–100. This is a heuristic, not a failure probability.

Example: one dependent, critical scope, one recent incident and previous failure yield 10+20+10+20=60 (high). An isolated critical target with an open incident yields 20+30=50 (medium).

No clock, database, HTTP, or frontend dependencies. Historical queries and 30-day cutoff belong to a future service. Proposed cutoff: inclusive `[asOf - 30 days, asOf]` using a single timestamp and incident creation time; confirm timestamp semantics when implementing incidents. Do not silently treat unavailable history as zero.
