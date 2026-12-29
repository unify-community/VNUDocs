import { z } from "zod";
export const searchSchema = z.object({
  q: z.string().trim().max(100).default(""),
  status: z.enum(["published", "pending"]).default("published"),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  courseSlug: z.string().max(100).optional(),
});
