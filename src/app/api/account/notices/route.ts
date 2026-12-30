import { api } from "@/lib/server/http";
import { accountNotices } from "@/modules/notice/notice.service";
export const GET = api(async (req) => Response.json(await accountNotices(req)));
