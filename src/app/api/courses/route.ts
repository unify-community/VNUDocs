import { api } from "@/lib/server/http";
import { listCourses } from "@/modules/search/search.service";
export const GET = api(async () => Response.json(await listCourses()));
