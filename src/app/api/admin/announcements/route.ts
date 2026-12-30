import { api } from "@/lib/server/http";
import {
  adminAnnouncements,
  createAnnouncement,
} from "@/modules/notice/notice.service";
export const GET = api(async (req) =>
  Response.json(await adminAnnouncements(req)),
);
export const POST = api(async (req) =>
  Response.json(await createAnnouncement(req), { status: 201 }),
);
