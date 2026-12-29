import { revalidateTag } from "next/cache";
import { api } from "@/lib/server/http";
import { requestCourse } from "@/modules/interaction/interaction.service";
export const PUT = api(
  async (req, ctx: { params: Promise<{ slug: string }> }) => {
    if (await requestCourse(req, (await ctx.params).slug))
      revalidateTag("course-demand", { expire: 0 });
    return new Response(null, { status: 204 });
  },
);
export const DELETE = PUT;
