import { z } from "zod";
import { contentValidationError } from "@/lib/content";

export const authSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(254),
  password: z.string().min(8, "Use at least 8 characters.").max(128),
});
export const uuidSchema = z.string().uuid();
export const titleSchema = z.string().trim().min(1, "Give your document a title.").max(200, "Keep titles under 200 characters.");
export const contentSchema = z.object({
  type: z.literal("doc"),
  content: z.array(z.record(z.string(), z.unknown())).optional(),
}).strict().superRefine((value, ctx) => {
  const message = contentValidationError(value);
  if (message) ctx.addIssue({ code: "custom", message });
});
export const createDocumentSchema = z.object({ title: titleSchema.default("Untitled document") }).strict();
export const updateDocumentSchema = z.object({ title: titleSchema.optional(), content: contentSchema.optional() }).strict()
  .refine((data) => data.title !== undefined || data.content !== undefined, "No changes supplied.");
export const shareSchema = z.object({
  email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
  role: z.enum(["viewer", "editor"]),
}).strict();
export const removeShareSchema = z.object({ user_id: uuidSchema }).strict();
