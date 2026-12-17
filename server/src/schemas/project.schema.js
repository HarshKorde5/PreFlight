import { z } from "zod";

export const projectIdSchema = z.object({
  projectId: z.string().regex(
    /^[0-9a-fA-F]{24}$/,
    "Invalid project ID"
  ),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, "Project name is required"),

  description: z.string().trim().optional(),

  repositoryUrl: z
    .string()
    .trim()
    .url("Invalid repository URL")
    .refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      "Only HTTP and HTTPS URLs are allowed"
    )
    .optional(),
}).strict();

export const updateProjectSchema = createProjectSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );