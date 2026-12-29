import { z } from "zod";
import { isUploadName } from "@/lib/upload-files";
const label = z.string().trim().min(1).max(100);
export const uploadSchema = z.object({
  title: z.string().trim().min(1).max(200),
  courseSlug: label,
  type: z.enum(["note", "slide", "exam", "lab"]),
  sha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  filename: z.string().max(255).refine(isUploadName),
  sizeBytes: z
    .int()
    .min(1)
    .max(25 * 1024 * 1024),
  copyright: z.literal(true),
  tags: z.array(label.max(40)).max(10).default([]),
  lecturer: label.optional(),
  studyTerm: label.optional(),
  pageCount: z.int().min(1).max(10000).optional(),
});
export const resubmitSchema = z.object({
  title: z.string().trim().min(1).max(200),
  courseSlug: label,
  type: z.enum(["note", "slide", "exam", "lab"]),
  copyright: z.literal(true),
  tags: z.array(label.max(40)).max(10).default([]),
  lecturer: label.nullish(),
  studyTerm: label.nullish(),
  pageCount: z.int().min(1).max(10000).nullish(),
});
