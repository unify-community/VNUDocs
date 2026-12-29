import { z } from "zod";
import { api } from "@/lib/server/http";
import { getCourses, getPublishedDocumentCounts } from "@/lib/data";
import { parseCourseFilters } from "@/lib/course-filters";
import { coursePage } from "@/lib/course-page";
import { schools } from "@/lib/labels";

export const GET = api(async (req) => {
  const params = new URL(req.url).searchParams;
  const filters = parseCourseFilters(params, schools);
  const section = z
    .enum(["documented", "pending"])
    .optional()
    .parse(params.get("section") ?? undefined);
  const offset = z.coerce
    .number()
    .int()
    .min(0)
    .max(100000)
    .parse(params.get("offset") ?? 0);
  const [courses, counts] = await Promise.all([
    getCourses(),
    getPublishedDocumentCounts(),
  ]);
  return Response.json(coursePage(courses, counts, filters, section, offset), {
    headers: {
      "Cache-Control": "public, max-age=15",
      "Vercel-CDN-Cache-Control":
        "public, s-maxage=30, stale-while-revalidate=30",
    },
  });
});
