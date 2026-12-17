
import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const componentIdSchema = z.object({
  componentId: z.string().regex(
    objectIdRegex,
    "Invalid component ID"
  ),
});

// Base schema without refinements
const componentBaseSchema = z.object({
  name: z.string().trim().min(1, "Component name is required"),

  description: z.string().trim().optional(),

  type: z.enum([
    "module",
    "service",
    "database",
    "integration",
  ]),

  ownerTeam: z.string().trim().min(1, "Owner team is required"),

  criticality: z.enum([
    "low",
    "medium",
    "high",
  ]).default("medium"),

  dependsOn: z.array(
    z.string().regex(objectIdRegex, "Invalid dependency ID")
  ).default([]),
}).strict();

// Reusable dependency validation
const validateDependencies = (data, ctx) => {
  const uniqueIds = new Set(data.dependsOn);

  if (uniqueIds.size !== data.dependsOn.length) {
    ctx.addIssue({
      code: "custom",
      path: ["dependsOn"],
      message: "Duplicate dependency IDs are not allowed",
    });
  }
};

// Create schema
export const createComponentSchema =
  componentBaseSchema.superRefine(validateDependencies);

// Update schema
export const updateComponentSchema = componentBaseSchema
  .partial()
  .strict()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  )
  .superRefine((data, ctx) => {
    if (data.dependsOn) {
      validateDependencies(data, ctx);
    }
  });
