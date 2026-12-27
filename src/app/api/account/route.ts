import { api } from "@/lib/server/http";
import { member, onboard } from "@/modules/user/user.service";
export const GET = api(async (req) =>
  Response.json(await member(req, "profile")),
);
export const POST = api(async (req) => Response.json(await onboard(req)));
