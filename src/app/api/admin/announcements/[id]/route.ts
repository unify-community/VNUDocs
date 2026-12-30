import { api, docId, type DocContext } from "@/lib/server/http";
import {
  editAnnouncement,
  removeAnnouncement,
} from "@/modules/notice/notice.service";
export const PATCH = api(async (req, ctx: DocContext) =>
  Response.json(await editAnnouncement(req, await docId(ctx))),
);
export const DELETE = api(async (req, ctx: DocContext) => {
  await removeAnnouncement(req, await docId(ctx));
  return new Response(null, { status: 204 });
});
