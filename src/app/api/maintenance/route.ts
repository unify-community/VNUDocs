import { createHash, timingSafeEqual } from "node:crypto";
import { api, Failure } from "@/lib/server/http";
import { clearExpiredLimits } from "@/lib/server/rate-limit";
import { recordEvent } from "@/lib/server/security-log";
import { pruneVisits } from "@/modules/visit/visit.repository";
import { pruneSecurityLog } from "@/modules/security/security.repository";
import {
  pruneAvatarTickets,
  pruneExpiredAuthRecords,
} from "@/modules/user/user.repository";
import { releaseSettledDocuments } from "@/modules/takedown/takedown.repository";
import { syncTopRanks } from "@/modules/notice/notice.repository";
import { pruneRetainedLocks } from "@/modules/user/retained-lock";
import {
  cleanupUploads,
  cleanupRejected,
  cleanupRemoved,
} from "@/modules/document/document.service";
function isCronAuthorized(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || !auth) return false;
  const expected = createHash("sha256")
    .update("Bearer " + secret)
    .digest();
  const actual = createHash("sha256").update(auth).digest();
  return timingSafeEqual(expected, actual);
}
export const GET = api(async (req) => {
  if (!isCronAuthorized(req)) throw new Failure(401, "UNAUTHORIZED");

  await clearExpiredLimits();
  await pruneAvatarTickets();
  await pruneExpiredAuthRecords();
  await pruneRetainedLocks();
  await pruneSecurityLog();
  await pruneVisits();
  const uploads = await cleanupUploads();
  const rejected = await cleanupRejected();
  const removed = await cleanupRemoved();
  const released = await releaseSettledDocuments();
  // Đứng cuối: bảng xếp hạng có lỗi thì phần dọn dẹp ở trên vẫn xong.
  const ranks = await syncTopRanks();
  await recordEvent(req, "maintenance");
  return Response.json({
    ...uploads,
    ...rejected,
    ...removed,
    ...released,
    ...ranks,
  });
});
