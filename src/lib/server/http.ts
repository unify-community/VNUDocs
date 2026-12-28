import { z } from "zod";
export class Failure extends Error {
  constructor(
    public status: number,
    code: string,
  ) {
    super(code);
  }
}
export function api<T>(handler: (req: Request, ctx: T) => Promise<Response>) {
  return async (req: Request, ctx: T) => {
    // Read request metadata before the catch so Next can defer prerendering.
    const origin = req.headers.get("origin");
    try {
      if (
        req.method !== "GET" &&
        (!process.env.BETTER_AUTH_URL ||
          origin !== new URL(process.env.BETTER_AUTH_URL).origin)
      )
        throw new Failure(403, "ORIGIN");
      return await handler(req, ctx);
    } catch (err) {
      if (err instanceof Failure)
        return Response.json({ error: err.message }, { status: err.status });
      if (err instanceof z.ZodError || err instanceof SyntaxError)
        return Response.json({ error: "INVALID_INPUT" }, { status: 400 });
      if (process.env.SENTRY_DSN) {
        const { captureException } = await import("@sentry/nextjs");
        captureException(err);
      }
      console.error("API error", err instanceof Error ? err.name : "unknown");
      return Response.json({ error: "INTERNAL" }, { status: 500 });
    }
  };
}
export type DocContext = { params: Promise<{ id: string }> };
export async function docId(ctx: DocContext) {
  return z.uuid().parse((await ctx.params).id);
}
