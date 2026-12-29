import { api } from "@/lib/server/http";
import { getCourses, getCourseBySlug } from "@/lib/data";
import { parseQuery } from "@/lib/quick-search";
export const GET = api(async (req) => {
  const params = new URL(req.url).searchParams;
  const slug = params.get("slug");
  const query = parseQuery(params.get("q"));
  const selected = slug ? await getCourseBySlug(slug) : null;
  const results = slug
    ? selected
      ? [selected]
      : []
    : query
      ? (await getCourses({ query })).slice(0, 30)
      : [];
  return Response.json(
    results.map(({ slug, name, code, school }) => ({
      slug,
      name,
      code,
      school,
    })),
    {
      headers: {
        "Cache-Control": "public, max-age=30",
        "Vercel-CDN-Cache-Control": "public, s-maxage=60",
      },
    },
  );
});
