import { z } from "zod";
import { isBadText } from "./pg-error";
import { recordAdminAction, recordEvent, toEventKind } from "./security-log";
export class Failure extends Error {
  constructor(
    public status: number,
    code: string,
    public publicDocumentId?: string,
  ) {
    super(code);
  }
}
const noStore = { "Cache-Control": "private, no-store" };
/** Trả lỗi cho người gọi, và ghi nhật ký an ninh khi lỗi đáng chú ý. */
async function fail(
  req: Request,
  status: number,
  error: string,
  publicDocumentId?: string,
) {
  const kind = toEventKind(req, status, error);
  if (kind) await recordEvent(req, kind);
  return Response.json(
    { error, publicDocumentId },
    { status, headers: noStore },
  );
}
export function api<T>(handler: (req: Request, ctx: T) => Promise<Response>) {
  return async (req: Request, ctx: T) => {
    // Read request metadata before the catch so Next can defer prerendering.
    const origin = req.headers.get("origin");
    try {
      if (
        // Next dùng chung hàm GET để trả lời HEAD.
        req.method !== "GET" &&
        req.method !== "HEAD" &&
        (!process.env.BETTER_AUTH_URL ||
          origin !== new URL(process.env.BETTER_AUTH_URL).origin)
      )
        throw new Failure(403, "ORIGIN");
      // PostgreSQL không nhận ký tự NUL ở bất kỳ ô chữ nào.
      if (/%00/.test(req.url)) throw new Failure(400, "INVALID_INPUT");
      const response = await handler(req, ctx);
      if (response.ok) await recordAdminAction(req);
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
      if (err instanceof Failure)
        return fail(req, err.status, err.message, err.publicDocumentId);
      if (
        err instanceof z.ZodError ||
        err instanceof SyntaxError ||
        isBadText(err)
      )
        return fail(req, 400, "INVALID_INPUT");
      if (process.env.SENTRY_DSN) {
        const { captureException } = await import("@sentry/nextjs");
        captureException(err);
      }
      console.error("API error", err instanceof Error ? err.name : "unknown");
      return fail(req, 500, "INTERNAL");
    }
  };
}
export type DocContext = { params: Promise<{ id: string }> };
export async function docId(ctx: DocContext) {
  return z.uuid().parse((await ctx.params).id);
}
