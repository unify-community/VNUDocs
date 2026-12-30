import { api } from "@/lib/server/http";
import { feedbackImage } from "@/modules/feedback/feedback.service";
type ImageContext = { params: Promise<{ id: string; imageId: string }> };
export const GET = api(async (req, ctx: ImageContext) => {
  const params = await ctx.params;
  const url = await feedbackImage(req, params.id, params.imageId);
  return new Response(null, {
    status: 307,
    headers: { Location: url, "Cache-Control": "private, no-store" },
  });
});
