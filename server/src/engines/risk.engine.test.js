import { describe, it, expect } from "vitest";
import { calculateRisk, getRiskLevel } from "./risk.engine.js";

const baseline = {
  affectedCount: 0,
  hasCriticalComponent: false,
  recentIncidentCount: 0,
  previousReleaseFailed: false,
  hasOpenIncident: false,
};
const score = (signals = {}) => calculateRisk({ ...baseline, ...signals });

describe("calculateRisk", () => {
  it("returns zero risk without reasons", () => {
    expect(score()).toEqual({ score: 0, level: "low", reasons: [] });
  });
  it.each([
    [{ affectedCount: 1 }, 10, "DEPENDENCY_IMPACT"],
    [{ affectedCount: 2 }, 20, "DEPENDENCY_IMPACT"],
    [{ affectedCount: 3 }, 30, "DEPENDENCY_IMPACT"],
    [{ affectedCount: 8 }, 30, "DEPENDENCY_IMPACT"],
    [{ hasCriticalComponent: true }, 20, "CRITICAL_COMPONENT"],
    [{ recentIncidentCount: 1 }, 10, "RECENT_INCIDENTS"],
    [{ recentIncidentCount: 2 }, 20, "RECENT_INCIDENTS"],
    [{ recentIncidentCount: 3 }, 30, "RECENT_INCIDENTS"],
    [{ recentIncidentCount: 6 }, 30, "RECENT_INCIDENTS"],
    [{ previousReleaseFailed: true }, 20, "PREVIOUS_FAILURE"],
    [{ hasOpenIncident: true }, 30, "OPEN_INCIDENT"],
  ])("scores individual signal %j", (signals, points, code) => {
    const result = score(signals);
    expect(result.score).toBe(points);
    expect(result.reasons).toEqual([{ code, points, message: expect.any(String) }]);
  });
  it("scores an isolated critical target with an open incident", () => {
    expect(score({ hasCriticalComponent: true, hasOpenIncident: true })).toMatchObject({ score: 50, level: "medium" });
  });
  it("returns the specified 60-point example", () => {
    const result = score({ affectedCount: 1, hasCriticalComponent: true, recentIncidentCount: 1, previousReleaseFailed: true });
    expect(result).toMatchObject({ score: 60, level: "high" });
    expect(result.reasons.map(({ code, points }) => [code, points])).toEqual([
      ["DEPENDENCY_IMPACT", 10], ["CRITICAL_COMPONENT", 20], ["RECENT_INCIDENTS", 10], ["PREVIOUS_FAILURE", 20],
    ]);
  });
  it("caps the final score while retaining raw reason points", () => {
    const result = score({ affectedCount: 8, hasCriticalComponent: true, recentIncidentCount: 6, previousReleaseFailed: true, hasOpenIncident: true });
    expect(result.score).toBe(100);
    expect(result.level).toBe("high");
    expect(result.reasons.map(r => r.points)).toEqual([30, 20, 30, 20, 30]);
  });
  it("does not mutate inputs and is deterministic", () => {
    const input = Object.freeze({ ...baseline, affectedCount: 2 });
    expect(calculateRisk(input)).toEqual(calculateRisk(input));
  });
  it.each([-1, 1.5, NaN, Infinity, "2", undefined])("rejects invalid counts %s", value => {
    expect(() => score({ affectedCount: value })).toThrow(TypeError);
    expect(() => score({ recentIncidentCount: value })).toThrow(TypeError);
  });
  it.each(["false", 0, null, undefined])("rejects invalid flags %s", value => {
    for (const flag of ["hasCriticalComponent", "previousReleaseFailed", "hasOpenIncident"]) {
      expect(() => score({ [flag]: value })).toThrow(TypeError);
    }
  });
});

describe("getRiskLevel", () => {
  it.each([[0, "low"], [29, "low"], [30, "medium"], [59, "medium"], [60, "high"], [100, "high"]])("classifies %i as %s", (value, level) => {
    expect(getRiskLevel(value)).toBe(level);
  });
});
