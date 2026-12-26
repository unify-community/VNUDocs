import { api } from "@/lib/server/http";
import { beginUpload } from "@/modules/document/document.service";
export const POST = api(async (req) =>
  Response.json(await beginUpload(req), { status: 201 }),
);
