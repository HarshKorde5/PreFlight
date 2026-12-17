import mongoose from "mongoose";

import Project from "../models/Project.js";
import Component from "../models/Component.js";

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const validateReferences = async ({
  projectId,
  dependsOn = [],
  componentId = null,
}) => {
  // 1. Check parent project.
  const projectExists = await Project.exists({
    _id: projectId,
  });

  if (!projectExists) {
    throw createError("Project not found", 404);
  }

  // 2. Check duplicate dependencies.
  const dependencyIds = dependsOn.map(String);

  if (new Set(dependencyIds).size !== dependencyIds.length) {
    throw createError(
      "Duplicate dependency IDs are not allowed",
      400
    );
  }

  // 3. Check valid ObjectIds.
  for (const id of dependencyIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw createError("Invalid dependency ID", 400);
    }
  }

  // 4. Prevent self-dependency.
  if (
    componentId &&
    dependencyIds.includes(String(componentId))
  ) {
    throw createError(
      "A component cannot depend on itself",
      400
    );
  }

  if (dependencyIds.length === 0) return;

  // 5. Check dependencies exist in the same project.
  const existingDependencies = await Component.find({
    _id: { $in: dependencyIds },
    projectId,
  }).select("_id");

  if (existingDependencies.length !== dependencyIds.length) {
    throw createError(
      "One or more dependencies do not exist in this project",
      400
    );
  }
};

export const createComponent = async (projectId, data) => {
  await validateReferences({
    projectId,
    dependsOn: data.dependsOn,
  });

  return await Component.create({
    ...data,
    projectId,
  });
};

export const getProjectComponents = async (projectId) => {
  const projectExists = await Project.exists({
    _id: projectId,
  });

  if (!projectExists) {
    throw createError("Project not found", 404);
  }

  return await Component.find({ projectId })
    .populate("dependsOn", "name type criticality ownerTeam")
    .sort({ createdAt: -1 });
};

export const getComponentById = async (componentId) => {
  const component = await Component.findById(componentId)
    .populate("dependsOn", "name type criticality ownerTeam")
    .populate("projectId", "name");

  if (!component) {
    throw createError("Component not found", 404);
  }

  return component;
};

export const updateComponent = async (componentId, data) => {
  const component = await Component.findById(componentId);

  if (!component) {
    throw createError("Component not found", 404);
  }

  const dependencies =
    data.dependsOn !== undefined
      ? data.dependsOn
      : component.dependsOn;

  await validateReferences({
    projectId: component.projectId,
    dependsOn: dependencies,
    componentId,
  });

  Object.assign(component, data);

  await component.save();

  return component;
};

export const deleteComponent = async (componentId) => {
  const component = await Component.findById(componentId);

  if (!component) {
    throw createError("Component not found", 404);
  }

  // Check other components.
  const componentReference = await Component.exists({
    _id: { $ne: componentId },
    dependsOn: componentId,
  });

  if (componentReference) {
    throw createError(
      "Cannot delete component: referenced by another component",
      409
    );
  }

  // Check release history.
  const releaseReference = await mongoose.connection
    .collection("releases")
    .findOne({ componentId: component._id });

  if (releaseReference) {
    throw createError(
      "Cannot delete component: referenced by a release",
      409
    );
  }

  // Check incident history.
  const incidentReference = await mongoose.connection
    .collection("incidents")
    .findOne({ componentId: component._id });

  if (incidentReference) {
    throw createError(
      "Cannot delete component: referenced by an incident",
      409
    );
  }

  await Component.deleteOne({
    _id: componentId,
  });

  return {
    message: "Component deleted successfully",
  };
};