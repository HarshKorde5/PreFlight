import { z } from 'zod';
export const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/);
export const createInput = z.object({ componentId: objectId, version: z.string().trim().min(1).max(80), environment: z.enum(['development', 'staging', 'production']), changeSummary: z.string().trim().max(2000).default('') }).strict();
export const toggleInput = z.object({ completed: z.boolean() }).strict();
export const approveInput = z.object({ overrideReason: z.string().trim().max(2000).optional() }).strict();
export const outcomeInput = z.object({ status: z.enum(['succeeded', 'failed', 'rolled_back']) }).strict();
export function parse(schema, value) { const result = schema.safeParse(value); if (!result.success) throw Object.assign(new Error(result.error.issues.map(i => i.message).join('; ')), { status: 400, statusCode: 400 }); return result.data; }
