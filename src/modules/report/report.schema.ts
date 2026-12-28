import { z } from "zod";
import { getReportErrors } from "@/lib/report";

export const reportSchema = z
  .object({
    reason: z.enum([
      "copyright",
      "confidential_exam",
      "personal_data",
      "malware",
      "wrong_information",
      "other",
    ]),
    // Chỉ "Lý do khác" mới bắt buộc mô tả.
    details: z.string().trim().default(""),
  })
  .refine((draft) => Object.keys(getReportErrors(draft)).length === 0);
