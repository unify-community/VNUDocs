import { api } from "@/lib/server/http";
import { requestCourse } from "@/modules/interaction/interaction.service";
export const PUT = api(
  async (req, ctx: { params: Promise<{ slug: string }> }) => {
    await requestCourse(req, (await ctx.params).slug);
    return new Response(null, { status: 204 });
  },
);
export const DELETE = PUT;
