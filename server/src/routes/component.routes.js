import express from "express";

import {
  createComponent,
  getProjectComponents,
  getComponent,
  updateComponent,
  deleteComponent,
} from "../controllers/component.controller.js";

import validate from "../middleware/validate.middleware.js";

import {
  projectIdSchema,
} from "../schemas/project.schema.js";

import {
  componentIdSchema,
  createComponentSchema,
  updateComponentSchema,
} from "../schemas/component.schema.js";

const router = express.Router();

// Nested project routes.
router.post(
  "/projects/:projectId/components",
  validate(projectIdSchema, "params"),
  validate(createComponentSchema),
  createComponent
);

router.get(
  "/projects/:projectId/components",
  validate(projectIdSchema, "params"),
  getProjectComponents
);

// Individual component routes.
router.get(
  "/components/:componentId",
  validate(componentIdSchema, "params"),
  getComponent
);

router.patch(
  "/components/:componentId",
  validate(componentIdSchema, "params"),
  validate(updateComponentSchema),
  updateComponent
);

router.delete(
  "/components/:componentId",
  validate(componentIdSchema, "params"),
  deleteComponent
);

export default router;