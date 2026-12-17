import Project from "../models/Project.js";

export const createProject = async (data) => {
  return await Project.create(data);
};

export const getAllProjects = async () => {
  return await Project.find().sort({
    createdAt: -1,
  });
};

export const getProjectById = async (projectId) => {
  const project = await Project.findById(projectId);

  if (!project) {
    const error = new Error("Project not found");
    error.statusCode = 404;
    throw error;
  }

  return project;
};

export const updateProject = async (projectId, data) => {
  const project = await Project.findByIdAndUpdate(
    projectId,
    { $set: data },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!project) {
    const error = new Error("Project not found");
    error.statusCode = 404;
    throw error;
  }

  return project;
};