import type { z } from "zod";
import type { reportSchema } from "./report.schema";
export type ReportInput = z.infer<typeof reportSchema>;
