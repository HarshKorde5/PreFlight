/** Classify a final risk score using the agreed thresholds. */
export function getRiskLevel(score) {
  if (score >= 60) return "high";
  if (score >= 30) return "medium";
  return "low";
}

/**
 * Score precomputed risk signals. No database access or clock dependency.
 * affectedCount excludes the target; boolean scope checks include it.
 * Counts must be nonnegative safe integers; flags must be booleans.
 */
export function calculateRisk({
  affectedCount,
  hasCriticalComponent,
  recentIncidentCount,
  previousReleaseFailed,
  hasOpenIncident,
}) {
  for (const [name, count] of Object.entries({ affectedCount, recentIncidentCount })) {
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new TypeError(`${name} must be a nonnegative safe integer`);
    }
  }
  for (const [name, flag] of Object.entries({ hasCriticalComponent, previousReleaseFailed, hasOpenIncident })) {
    if (typeof flag !== "boolean") {
      throw new TypeError(`${name} must be a boolean`);
    }
  }

  const reasons = [];
  if (affectedCount > 0) {
    reasons.push({
      code: "DEPENDENCY_IMPACT",
      points: Math.min(affectedCount, 3) * 10,
      message: affectedCount === 1 ? "One dependent component is affected" : `${affectedCount} dependent components are affected`,
    });
  }
  if (hasCriticalComponent) {
    reasons.push({ code: "CRITICAL_COMPONENT", points: 20, message: "A critical component is in scope" });
  }
  if (recentIncidentCount > 0) {
    reasons.push({
      code: "RECENT_INCIDENTS",
      points: Math.min(recentIncidentCount, 3) * 10,
      message: recentIncidentCount === 1 ? "One recent incident exists" : `${recentIncidentCount} recent incidents exist`,
    });
  }
  if (previousReleaseFailed) {
    reasons.push({ code: "PREVIOUS_FAILURE", points: 20, message: "Previous release failed or was rolled back" });
  }
  if (hasOpenIncident) {
    reasons.push({ code: "OPEN_INCIDENT", points: 30, message: "An open incident exists in scope" });
  }

  const score = Math.min(100, reasons.reduce((sum, reason) => sum + reason.points, 0));
  return { score, level: getRiskLevel(score), reasons };
}
