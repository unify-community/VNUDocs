export async function GET(
  _request: Request,
  context: RouteContext<"/samples/[file]">,
) {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
  ) {
    const { serveSample } = await import("@/lib/data/mock/serve-sample");
    return serveSample((await context.params).file);
  }
  return new Response(null, { status: 404 });
}
