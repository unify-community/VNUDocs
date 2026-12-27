import { z } from "zod";
export const reportSchema = z.object({
  reason: z.enum([
    "copyright",
    "confidential_exam",
    "personal_data",
    "malware",
    "wrong_information",
    "other",
  ]),
  details: z.string().trim().min(1).max(2000),
});
