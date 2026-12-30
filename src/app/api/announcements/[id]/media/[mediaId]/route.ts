import { z } from "zod";
import { api } from "@/lib/server/http";
import { announcementMedia } from "@/modules/notice/notice.service";
type MediaContext = { params: Promise<{ id: string; mediaId: string }> };
export const GET = api(async (req, ctx: MediaContext) => {
  const params = await ctx.params;
  const url = await announcementMedia(
    req,
    z.uuid().parse(params.id),
    z.uuid().parse(params.mediaId),
  );
  return new Response(null, {
    status: 307,
    headers: { Location: url, "Cache-Control": "private, max-age=60" },
  });
});
