import { revalidateTag } from "next/cache";
import { PUBLIC_IDENTITY_TAG } from "@/lib/public-identity";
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
export const POST = api(async (req) => {
  const result = await onboard(req);
  revalidateTag(PUBLIC_IDENTITY_TAG, { expire: 0 });
  return Response.json(result);
});
export const PATCH = api(async (req) => {
  const result = await patchAccount(req);
  revalidateTag(PUBLIC_IDENTITY_TAG, { expire: 0 });
  return Response.json(result);
});
export const DELETE = api(async (req) => {
  await deleteAccount(req);
  revalidateTag(PUBLIC_IDENTITY_TAG, { expire: 0 });
  return new Response(null, { status: 204 });
});
