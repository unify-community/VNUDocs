import { limitReads } from "@/lib/server/caller";
import { api } from "@/lib/server/http";
import { announcementList } from "@/modules/notice/notice.service";
export const GET = api(async (req) => {
  await limitReads(req, "announcements");
  return Response.json(await announcementList(), {
    headers: {
      "Cache-Control":
        "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  });
});
