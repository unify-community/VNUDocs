import { api } from "@/lib/server/http";
import { addSchool } from "@/modules/admin/admin.service";
export const POST = api(async (req) =>
  Response.json(await addSchool(req), { status: 201 }),
);
