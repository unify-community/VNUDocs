import { z } from "zod";
const label = z.string().trim().min(1).max(100);
const evidenceSchema = z.object({
  filename: z
    .string()
    .max(255)
    .regex(/^.+\.(pdf|png|jpg|jpeg|webp)$/i),
  sizeBytes: z
    .int()
    .min(1)
    .max(5 * 1024 * 1024),
});
export const uploadSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    courseSlug: label,
    type: z.enum(["note", "slide", "exam", "lab"]),
    filename: z
      .string()
      .max(255)
      .regex(/^.+\.(pdf|md|txt|py|java|cpp|c|js|ts)$/i),
    sizeBytes: z
      .int()
      .min(1)
      .max(25 * 1024 * 1024),
    copyright: z.literal(true),
    tags: z.array(label.max(40)).max(10).default([]),
    lecturer: label.optional(),
    studyTerm: label.optional(),
    permissionNote: z.string().trim().min(1).max(500).optional(),
    evidence: evidenceSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if ((data.type === "slide" || data.type === "exam") && !data.evidence) {
      ctx.addIssue({
        code: "custom",
        path: ["evidence"],
        message: "EVIDENCE_REQUIRED",
      });
    }
  });
