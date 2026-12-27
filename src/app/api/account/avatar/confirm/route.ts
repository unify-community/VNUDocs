import { api } from "@/lib/server/http";
import { confirmAvatarUpload } from "@/modules/user/user.service";
export const POST = api(async (req) =>
  Response.json(await confirmAvatarUpload(req)),
);
