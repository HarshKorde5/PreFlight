import { apiRequest } from "./api";

export const getProjects = () => {
  return apiRequest("/projects");
};

export const createProject = (data) => {
  return apiRequest("/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const getProjectById = (projectId) => {
  return apiRequest(`/projects/${projectId}`);
};

export const updateProject = (projectId, data) => {
  return apiRequest(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
};