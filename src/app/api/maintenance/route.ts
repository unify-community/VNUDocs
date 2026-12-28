import { api, Failure } from "@/lib/server/http";
import { clearExpiredLimits } from "@/lib/server/rate-limit";
import {
  pruneAvatarTickets,
  pruneExpiredAuthRecords,
} from "@/modules/user/user.repository";
import {
  cleanupUploads,
  cleanupRejected,
} from "@/modules/document/document.service";
export const GET = api(async (req) => {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    throw new Failure(401, "UNAUTHORIZED");

  await clearExpiredLimits();
  await pruneAvatarTickets();
  await pruneExpiredAuthRecords();
  const uploads = await cleanupUploads();
  const rejected = await cleanupRejected();
  return Response.json({ ...uploads, ...rejected });
});
