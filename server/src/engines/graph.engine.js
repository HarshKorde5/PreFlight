/**
 * Determines all components affected by a change to a target component.
 *
 * Uses reverse dependency traversal with Breadth-First Search (BFS).
 *
 * @param {Array} components - Components belonging to one project.
 * @param {string|ObjectId} targetId - ID of the changed component.
 * @returns {Array<{componentId: string, depth: number}>}
 */
export function getAffectedComponents(components, targetId) {
  if (!Array.isArray(components)) {
    throw new TypeError("Components must be an array");
  }

  if (!targetId) {
    throw new Error("Target component ID is required");
  }

  const reverseGraph = new Map();

  // Initialize reverse adjacency list.
  for (const component of components) {
    const id = String(component._id);

    if (!reverseGraph.has(id)) {
      reverseGraph.set(id, []);
    }

    for (const dependency of component.dependsOn ?? []) {
      const dependencyId = String(
        dependency?._id ?? dependency
      );

      if (!reverseGraph.has(dependencyId)) {
        reverseGraph.set(dependencyId, []);
      }

      reverseGraph.get(dependencyId).push(id);
    }
  }

  const start = String(targetId);

  // BFS initialization.
  const visited = new Set([start]);

  const queue = [
    {
      id: start,
      depth: 0,
    },
  ];

  const affected = [];

  // Breadth-First Search.
  for (let i = 0; i < queue.length; i++) {
    const { id, depth } = queue[i];

    const dependents = reverseGraph.get(id) ?? [];

    for (const dependent of dependents) {
      if (visited.has(dependent)) {
        continue;
      }

      visited.add(dependent);

      const result = {
        componentId: dependent,
        depth: depth + 1,
      };

      affected.push(result);

      queue.push({
        id: dependent,
        depth: depth + 1,
      });
    }
  }

  return affected;
}