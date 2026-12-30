import { api } from "@/lib/server/http";
import { beginAnnouncementMedia } from "@/modules/notice/notice.service";
export const POST = api(async (req) =>
  Response.json(await beginAnnouncementMedia(req), { status: 201 }),
);
