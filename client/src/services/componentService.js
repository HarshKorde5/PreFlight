import { apiRequest } from "./api";

export const getProjectComponents = (projectId) => {
  return apiRequest(`/projects/${projectId}/components`);
};

export const createComponent = (projectId, data) => {
  return apiRequest(`/projects/${projectId}/components`, {
    method: "POST",
    body: JSON.stringify(data),
  });
};

export const getComponentById = (componentId) => {
  return apiRequest(`/components/${componentId}`);
};

export const updateComponent = (componentId, data) => {
  return apiRequest(`/components/${componentId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
};

export const deleteComponent = (componentId) => {
  return apiRequest(`/components/${componentId}`, {
    method: "DELETE",
  });
};