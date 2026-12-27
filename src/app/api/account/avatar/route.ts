import { api } from "@/lib/server/http";
import { beginAvatarUpload, deleteAvatar } from "@/modules/user/user.service";
export const POST = api(async (req) =>
  Response.json(await beginAvatarUpload(req), { status: 201 }),
);
export const DELETE = api(async (req) => {
  await deleteAvatar(req);
  return new Response(null, { status: 204 });
});
