import { api } from "@/lib/server/http";
import { withdraw } from "@/modules/user/user.service";
export const DELETE = api(async (req) => {
  await withdraw(req);
  return new Response(null, { status: 204 });
});
