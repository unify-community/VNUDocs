import { revalidateTag } from "next/cache";
import { PUBLIC_IDENTITY_TAG } from "@/lib/public-identity";
import { api } from "@/lib/server/http";
import { consentHistory, withdraw } from "@/modules/user/user.service";
export const GET = api(async (req) =>
  Response.json(await consentHistory(req), {
    headers: { "Cache-Control": "private, no-store" },
  }),
);
export const DELETE = api(async (req) => {
  await withdraw(req);
  revalidateTag(PUBLIC_IDENTITY_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
});
