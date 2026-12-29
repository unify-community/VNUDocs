import { verifyHuman } from "@/lib/server/turnstile";
import { api } from "@/lib/server/http";
import { beginUpload } from "@/modules/document/document.service";
export const POST = api(async (req) => {
  await verifyHuman(req, "upload");
  return Response.json(await beginUpload(req), { status: 201 });
});
