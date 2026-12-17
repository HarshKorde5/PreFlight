import Component from "../models/Component.js";

import {
  getAffectedComponents,
} from "../engines/graph.engine.js";

export const analyzeComponentImpact = async (
  projectId,
  targetComponentId
) => {
  const target = await Component.findOne({
    _id: targetComponentId,
    projectId,
  }).select("_id");

  if (!target) {
    const error = new Error("Component not found");
    error.statusCode = 404;
    throw error;
  }

  const components = await Component.find({
    projectId,
  }).select("_id dependsOn");

  return getAffectedComponents(
    components,
    target._id
  );
};