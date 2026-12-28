import { afterEach, expect, it, vi } from "vitest";
import { GET } from "./route";

afterEach(() => vi.unstubAllEnvs());

function request(file: string) {
  return GET(new Request("http://localhost/samples/" + file), {
    params: Promise.resolve({ file }),
  });
}

it("production chặn tệp mẫu kể cả khi bật cờ mock", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_MOCK_SESSION", "true");
  expect((await request("tai-lieu-mau.pdf")).status).toBe(404);
});

it("development chỉ phục vụ tệp cho phép khi bật mock", async () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("NEXT_PUBLIC_MOCK_SESSION", "false");
  expect((await request("tai-lieu-mau.pdf")).status).toBe(404);
  vi.stubEnv("NEXT_PUBLIC_MOCK_SESSION", "true");
  expect((await request("../now.ts")).status).toBe(404);
  for (const extension of ["pdf", "md", "cpp"]) {
    const response = await request("tai-lieu-mau." + extension);
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  }
});
