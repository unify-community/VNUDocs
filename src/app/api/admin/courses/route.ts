import { api } from "@/lib/server/http";
import { addCourse } from "@/modules/admin/admin.service";
export const POST = api(async (req) =>
  Response.json(await addCourse(req), { status: 201 }),
);
