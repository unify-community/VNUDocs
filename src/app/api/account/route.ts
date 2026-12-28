import { api } from "@/lib/server/http";
import {
  member,
  onboard,
  patchAccount,
  deleteAccount,
} from "@/modules/user/user.service";
export const GET = api(async (req) =>
  Response.json(await member(req, "profile")),
);
export const POST = api(async (req) => Response.json(await onboard(req)));
export const PATCH = api(async (req) => Response.json(await patchAccount(req)));
export const DELETE = api(async (req) => {
  await deleteAccount(req);
  return new Response(null, { status: 204 });
});
