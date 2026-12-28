import { z } from "zod";

const shortText = z.string().trim().min(1).max(200);
const optionalShort = z.string().trim().min(1).max(200).nullish();

export const partySchema = z.object({
  name: shortText,
  address: z.string().trim().min(1).max(500),
  email: z.email().max(255),
  phone: z.string().trim().min(6).max(30),
  idNumber: z.string().trim().min(4).max(50),
  authorization: z.string().trim().min(1).max(500).nullish(),
});

export const takedownSubmitSchema = z.discriminatedUnion("track", [
  z.object({
    track: z.literal("A"),
    documentId: z.uuid(),
    requesterType: z
      .enum(["authority", "rights_holder", "other"])
      .default("other"),
    requester: z
      .object({
        name: optionalShort,
        address: z.string().trim().min(1).max(500).nullish(),
        email: z.email().max(255).nullish(),
        phone: z.string().trim().min(6).max(30).nullish(),
        idNumber: z.string().trim().min(4).max(50).nullish(),
        authorization: z.string().trim().min(1).max(500).nullish(),
      })
      .optional(),
    reason: z.string().trim().min(1).max(2000),
    evidence: z.array(z.string().trim().min(1).max(1000)).max(20).default([]),
  }),
  z.object({
    track: z.literal("B"),
    documentId: z.uuid(),
    requesterType: z
      .enum(["authority", "rights_holder", "other"])
      .default("rights_holder"),
    requester: partySchema,
    reason: z.string().trim().min(1).max(2000),
    evidence: z.array(z.string().trim().min(1).max(1000)).min(1).max(20),
    commitment: z.literal(true),
  }),
]);

export const takedownActionSchema = z.object({
  action: z.enum(["hide", "restore", "remove", "dismiss"]),
  resolutionNote: z.string().trim().min(1).max(1000).optional(),
  notified: z.boolean().optional(),
});

export const counterNoticeSchema = z.object({
  party: partySchema,
  statement: z.string().trim().min(1).max(2000),
  evidence: z.array(z.string().trim().min(1).max(1000)).min(1).max(20),
  commitment: z.literal(true),
});

export const takedownListSchema = z.object({
  id: z.uuid().optional(),
  status: z
    .enum([
      "received",
      "hidden",
      "countered",
      "restored",
      "removed",
      "dismissed",
    ])
    .optional(),
  track: z.enum(["A", "B"]).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).max(100000).default(0),
});
