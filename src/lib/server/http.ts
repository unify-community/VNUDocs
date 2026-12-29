import { z } from "zod";
import { isBadText } from "./pg-error";
export class Failure extends Error {
  constructor(
    public status: number,
    code: string,
    public publicDocumentId?: string,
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
      // PostgreSQL không nhận ký tự NUL ở bất kỳ ô chữ nào.
      if (/%00/.test(req.url)) throw new Failure(400, "INVALID_INPUT");
      const response = await handler(req, ctx);
      // Only explicitly public reads can opt into shared caching.
      if (
        req.method !== "GET" ||
        !response.ok ||
        response.headers.has("set-cookie") ||
        !response.headers.has("cache-control")
      ) {
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.delete("CDN-Cache-Control");
        response.headers.delete("Vercel-CDN-Cache-Control");
      }
      return response;
    } catch (err) {
      const headers = { "Cache-Control": "private, no-store" };
      if (err instanceof Failure)
        return Response.json(
          { error: err.message, publicDocumentId: err.publicDocumentId },
          { status: err.status, headers },
        );
      if (
        err instanceof z.ZodError ||
        err instanceof SyntaxError ||
        isBadText(err)
      )
        return Response.json(
          { error: "INVALID_INPUT" },
          { status: 400, headers },
        );
      if (process.env.SENTRY_DSN) {
        const { captureException } = await import("@sentry/nextjs");
        captureException(err);
      }
      console.error("API error", err instanceof Error ? err.name : "unknown");
      return Response.json({ error: "INTERNAL" }, { status: 500, headers });
    }
  };
}
export type DocContext = { params: Promise<{ id: string }> };
export async function docId(ctx: DocContext) {
  return z.uuid().parse((await ctx.params).id);
}
