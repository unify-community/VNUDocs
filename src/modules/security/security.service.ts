import { z } from "zod";
import { STORAGE_LIMIT } from "@/lib/server/quota";
import { securityPeriods, type SecurityReport } from "@/lib/security";
import { FEEDBACK_STORAGE_LIMIT } from "@/modules/feedback/feedback.service";
import { MEDIA_LIMIT } from "@/modules/notice/notice.service";
import { member } from "@/modules/user/user.service";
import { getSecurityChecks } from "./security.checks";
import { readSecurityReport } from "./security.repository";

const querySchema = z.object({
  days: z.coerce
    .number()
    .pipe(z.literal([...securityPeriods]))
    .default(30),
});

export async function securityReport(req: Request): Promise<SecurityReport> {
  await member(req, "admin");
  const { days } = querySchema.parse(
    Object.fromEntries(new URL(req.url).searchParams),
  );
  const { storage, ...rest } = await readSecurityReport(days);
  return {
    ...rest,
    days,
    generatedAt: new Date().toISOString(),
    storage: {
      ...storage,
      documentsLimit: STORAGE_LIMIT,
      announcementsLimit: MEDIA_LIMIT,
      feedbackLimit: FEEDBACK_STORAGE_LIMIT,
    },
    checks: getSecurityChecks(rest.lastMaintenance),
  };
}
