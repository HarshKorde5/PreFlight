import { describe, it, expect } from "vitest";

import {
  getAffectedComponents,
} from "./graph.engine.js";

const components = [
  {
    _id: "frontend",
    name: "Frontend",
    dependsOn: ["api"],
  },
  {
    _id: "api",
    name: "API",
    dependsOn: ["database"],
  },
  {
    _id: "database",
    name: "Database",
    dependsOn: [],
  },
];

describe("getAffectedComponents", () => {
  it("should return no affected components for an isolated component", () => {
    const result = getAffectedComponents(
      [{ _id: "isolated", dependsOn: [] }],
      "isolated"
    );

    expect(result).toEqual([]);
  });

  it("should identify direct dependents", () => {
    const result = getAffectedComponents(
      components,
      "api"
    );

    expect(result).toEqual([
      {
        componentId: "frontend",
        depth: 1,
      },
    ]);
  });

  it("should identify transitive dependents", () => {
    const result = getAffectedComponents(
      components,
      "database"
    );

    expect(result).toEqual([
      {
        componentId: "api",
        depth: 1,
      },
      {
        componentId: "frontend",
        depth: 2,
      },
    ]);
  });

  it("should not return duplicate components in a diamond graph", () => {
    const diamond = [
      {
        _id: "A",
        dependsOn: ["B", "C"],
      },
      {
        _id: "B",
        dependsOn: ["D"],
      },
      {
        _id: "C",
        dependsOn: ["D"],
      },
      {
        _id: "D",
        dependsOn: [],
      },
    ];

    const result = getAffectedComponents(
      diamond,
      "D"
    );

    expect(result).toHaveLength(3);

    expect(result).toEqual(
      expect.arrayContaining([
        { componentId: "B", depth: 1 },
        { componentId: "C", depth: 1 },
        { componentId: "A", depth: 2 },
      ])
    );
  });

  it("should terminate when circular dependencies exist", () => {
    const circular = [
      {
        _id: "A",
        dependsOn: ["B"],
      },
      {
        _id: "B",
        dependsOn: ["A"],
      },
    ];

    const result = getAffectedComponents(
      circular,
      "A"
    );

    expect(result).toEqual([
      {
        componentId: "B",
        depth: 1,
      },
    ]);
  });

  it("should handle components from multiple projects when given isolated project data", () => {
    const projectA = [
      {
        _id: "A1",
        dependsOn: ["A2"],
      },
      {
        _id: "A2",
        dependsOn: [],
      },
    ];

    const result = getAffectedComponents(
      projectA,
      "A2"
    );

    expect(result).toEqual([
      {
        componentId: "A1",
        depth: 1,
      },
    ]);
  });

  it("should not return the target component", () => {
    const result = getAffectedComponents(
      components,
      "database"
    );

    expect(result.some(
      (item) => item.componentId === "database"
    )).toBe(false);
  });

  it("should reject missing target IDs", () => {
    expect(() =>
      getAffectedComponents(components, null)
    ).toThrow("Target component ID is required");
  });
});
// Stage 3 regression coverage: traversal direction and shortest path.
describe("graph regression cases", () => {
  it("does not traverse upstream dependencies", () => {
    expect(getAffectedComponents(components, "frontend")).toEqual([]);
  });

  it("uses the shortest depth when direct and indirect paths overlap", () => {
    const graph = [
      { _id: "A", dependsOn: ["B", "C"] },
      { _id: "B", dependsOn: ["C"] },
      { _id: "C", dependsOn: [] },
    ];
    expect(getAffectedComponents(graph, "C")).toEqual([
      { componentId: "A", depth: 1 },
      { componentId: "B", depth: 1 },
    ]);
  });
});
