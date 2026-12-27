import { z } from "zod";

export const adminListSchema = z.object({
  q: z.string().trim().max(100).default(""),
  school: z.string().trim().min(1).max(30).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});

export const sanctionSchema = z.discriminatedUnion("level", [
  z.object({
    level: z.literal("warning"),
    reason: z.string().trim().min(1).max(500),
  }),
  z.object({
    level: z.literal("temporary"),
    reason: z.string().trim().min(1).max(500),
    unlockAt: z.iso.datetime(),
  }),
  z.object({
    level: z.literal("permanent"),
    reason: z.string().trim().min(1).max(500),
  }),
  z.object({
    level: z.literal("lifted"),
    reason: z.string().trim().min(1).max(500),
    appealNote: z.string().trim().min(1).max(1000).optional(),
    appealStatus: z.enum(["approved", "rejected"]).optional(),
  }),
]);

export const schoolCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(20)
    .regex(/^[A-Z0-9_]+$/),
  name: z.string().trim().min(1).max(200),
});

export const schoolUpdateSchema = z.object({
  name: z.string().trim().min(1).max(200),
});

const semesterSchema = z.enum(["HK1", "HK2", "HK3", "HK4"]);
const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9-]+$/);

export const courseCreateSchema = z.object({
  slug: slugSchema,
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(200),
  school: z.string().trim().min(2).max(20),
  credits: z.int().min(0).max(20),
  semesters: z.array(semesterSchema).max(4).default([]),
  aliases: z.array(z.string().trim().min(1).max(100)).max(20).default([]),
});

export const courseUpdateSchema = z.object({
  code: z.string().trim().min(1).max(40).optional(),
  name: z.string().trim().min(1).max(200).optional(),
  credits: z.int().min(0).max(20).optional(),
  semesters: z.array(semesterSchema).max(4).optional(),
  aliases: z.array(z.string().trim().min(1).max(100)).max(20).optional(),
});
