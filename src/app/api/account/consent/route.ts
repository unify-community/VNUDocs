import { api } from "@/lib/server/http";
import { consentHistory, withdraw } from "@/modules/user/user.service";
export const GET = api(async (req) =>
  Response.json(await consentHistory(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
export const DELETE = api(async (req) => {
  await withdraw(req);
  return new Response(null, { status: 204 });
});
