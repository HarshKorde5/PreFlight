import express from "express";

import {
  createProject,
  getProjects,
  getProject,
  updateProject,
} from "../controllers/project.controller.js";

import validate from "../middleware/validate.middleware.js";

import {
  projectIdSchema,
  createProjectSchema,
  updateProjectSchema,
} from "../schemas/project.schema.js";

const router = express.Router();

router.post(
  "/",
  validate(createProjectSchema),
  createProject
);

router.get("/", getProjects);

router.get(
  "/:projectId",
  validate(projectIdSchema, "params"),
  getProject
);

router.patch(
  "/:projectId",
  validate(projectIdSchema, "params"),
  validate(updateProjectSchema),
  updateProject
);

export default router;