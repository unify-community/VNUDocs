import { api } from "@/lib/server/http";
import { seeAccountNotices } from "@/modules/notice/notice.service";
export const POST = api(async (req) => {
  await seeAccountNotices(req);
  return new Response(null, { status: 204 });
});
