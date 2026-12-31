import { z } from "zod";
export const reviewSchema = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("hidden"),
    reason: z.string().trim().min(1).max(500),
  }),
  z.object({
    status: z.literal("published"),
    checks: z.object({
      readable: z.literal(true),
      allowed: z.literal(true),
      privacy: z.literal(true),
    }),
  }),
  z.object({
    status: z.literal("rejected"),
    reason: z.string().trim().min(1).max(500),
  }),
]);
/** `id` để mở thẳng một bài chưa nằm trong trang đầu. */
export const pendingSchema = z.object({
  status: z.enum(["pending", "restorable"]).default("pending"),
  id: z.uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});
