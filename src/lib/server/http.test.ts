import { expect, it } from "vitest";
import { api, Failure } from "./http";
const request = new Request("https://example.org/api/account");
it("defaults to private responses for data and errors", async () => {
  for (const handler of [
    async () => Response.json({}),
    async () => {
      throw new Failure(403, "FORBIDDEN");
    },
  ]) {
    const response = await api(handler)(request, {});
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  }
});
it("keeps shared cache directives only for anonymous public responses", async () => {
  for (const cookie of [true, false]) {
    const headers = new Headers({
      "Cache-Control": "public, max-age=15",
      "Vercel-CDN-Cache-Control": "public, s-maxage=30",
    });
    if (cookie) headers.set("Set-Cookie", "test=value");
    const response = await api(async () => Response.json({}, { headers }))(
      request,
      {},
    );
    expect(response.headers.get("cache-control")).toBe(
      cookie ? "private, no-store" : "public, max-age=15",
    );
    expect(response.headers.has("vercel-cdn-cache-control")).toBe(!cookie);
  }
});
it("chỉ bắt buộc cùng nguồn với yêu cầu có ghi dữ liệu", async () => {
  const status = async (method: string) =>
    (
      await api(async () => Response.json({}))(
        new Request(request.url, { method }),
        {},
      )
    ).status;
  expect(await status("HEAD")).toBe(200);
  for (const method of ["POST", "PUT", "PATCH", "DELETE"])
    expect(await status(method)).toBe(403);
});
