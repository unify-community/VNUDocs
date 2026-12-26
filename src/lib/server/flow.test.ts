import { it, expect, vi, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { makeSignature } from "better-auth/crypto";
import { allowed } from "@/modules/auth/auth.service";
import { POST as onboard } from "@/app/api/account/route";
import { POST as upload } from "@/app/api/upload/route";
import { POST as confirm } from "@/app/api/upload/[id]/confirm/route";
import { GET as search } from "@/app/api/documents/route";
import {
  PATCH as review,
  DELETE as remove,
} from "@/app/api/documents/[id]/route";
import { GET as download } from "@/app/api/documents/[id]/download/route";
import { POST as report } from "@/app/api/documents/[id]/reports/route";
import { db } from "@/db";
import { user, session, courses, schools, categories } from "@/db/schema";

vi.mock("@/db", async () => {
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const { Pool } = await import("pg");
  return {
    db: drizzle(new Pool({ connectionString: process.env.VNU_TEST_URL })),
  };
});
vi.mock("./storage", async (importOriginal) => {
  vi.stubEnv("R2_ACCOUNT_ID", "test");
  vi.stubEnv("R2_BUCKET_NAME", "private-test");
  vi.stubEnv("R2_ACCESS_KEY_ID", "test");
  vi.stubEnv("R2_SECRET_ACCESS_KEY", "test");
  return {
    ...(await importOriginal<typeof import("./storage")>()),
    copyAndCheck: vi.fn(),
    remove: vi.fn(async () => {}),
  };
});
afterAll(async () => {
  await db.$client.end();
  vi.unstubAllEnvs();
});
it("accepts only verified exact domains", () => {
  vi.stubEnv("ALLOWED_EMAIL_DOMAINS", "vnu.edu.vn");
  expect(allowed("a@vnu.edu.vn", true)).toBe(true);
  expect(allowed("a@vnu.edu.vn", false)).toBe(false);
  expect(allowed("a@evilvnu.edu.vn", true)).toBe(false);
});
it.runIf(process.env.VNU_TEST_URL)(
  "migrates PostgreSQL and checks session, approval and signed URLs",
  async () => {
    const origin = "http://localhost:3000";
    const secret = crypto.randomUUID();
    vi.stubEnv("BETTER_AUTH_SECRET", secret);
    vi.stubEnv("BETTER_AUTH_URL", origin);
    vi.stubEnv("GOOGLE_CLIENT_ID", "test");
    vi.stubEnv("GOOGLE_CLIENT_SECRET", "test");
    await db.$client.query(
      readFileSync("src/db/migrations/0000_vnudocs.sql", "utf8"),
    );
    await db.insert(schools).values({ code: "UET" });
    await db.insert(categories).values({ type: "note" });
    await db.insert(courses).values({
      slug: "test",
      name: "Toán",
      school: "UET",
      code: "T",
      credits: 3,
      semesters: [],
    });
    const cookies: Record<string, string> = {};
    for (const role of ["student", "admin"] as const) {
      const token = crypto.randomUUID();
      await db.insert(user).values({
        id: role,
        name: role,
        email: role + "@vnu.edu.vn",
        emailVerified: true,
        role,
      });
      await db.insert(session).values({
        id: role,
        userId: role,
        token,
        expiresAt: new Date(Date.now() + 3600000),
      });
      cookies[role] =
        "better-auth.session_token=" +
        encodeURIComponent(token + "." + (await makeSignature(token, secret)));
    }
    function req(role = "", body?: unknown, method = body ? "POST" : "GET") {
      return new Request(origin + "/api/documents?q=toan", {
        method,
        headers: {
          origin,
          ...(role ? { cookie: cookies[role] } : {}),
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
    }
    expect((await upload(req("student", {}), {})).status).toBe(403);
    for (const role of ["student", "admin"]) {
      const result = await onboard(
        req(role, {
          school: "UET",
          nickname: role,
          faculty: "CS",
          cohort: "K70",
          terms: true,
          privacy: true,
          ...(role === "admin" ? { showOnLeaderboard: true } : {}),
        }),
        {},
      );
      expect(await result.json()).toMatchObject({
        ready: true,
        showOnLeaderboard: role === "admin",
      });
    }
    const created = await upload(
      req("student", {
        courseSlug: "test",
        type: "note",
        filename: "notes.md",
        sizeBytes: 10,
        title: "Lecture",
        copyright: true,
      }),
      {},
    );
    const { id, url } = await created.json();
    expect(new URL(url).searchParams.get("X-Amz-SignedHeaders")).toContain(
      "content-length;content-type",
    );
    const ctx = { params: Promise.resolve({ id }) };
    expect((await confirm(req("admin", {}), ctx)).status).toBe(404);
    expect((await confirm(req("student", {}), ctx)).status).toBe(200);
    expect((await confirm(req("student", {}), ctx)).status).toBe(404);
    const queue = (role: string) =>
      search(
        new Request(origin + "/api/documents?status=pending", {
          headers: req(role).headers,
        }),
        {},
      );
    expect((await queue("student")).status).toBe(403);
    expect(await (await queue("admin")).json()).toMatchObject([
      { id, status: "pending" },
    ]);
    expect(await (await search(req(), {})).json()).toEqual([]);
    expect((await download(req(), ctx)).status).not.toBe(200);
    expect(
      (await review(req("student", { status: "published" }, "PATCH"), ctx))
        .status,
    ).toBe(403);
    expect(
      (await review(req("admin", { status: "published" }, "PATCH"), ctx))
        .status,
    ).toBe(200);
    const visible = await (await search(req(), {})).json();
    expect(visible).toMatchObject([{ id }]);
    expect(visible[0]).not.toHaveProperty("objectKey");
    expect(visible[0]).not.toHaveProperty("reviewerId");
    expect((await download(req(), ctx)).status).toBe(200);
    expect(
      (
        await report(
          req("student", { reason: "other", details: "Duplicate" }),
          ctx,
        )
      ).status,
    ).toBe(201);
    expect(
      (await remove(req("student", undefined, "DELETE"), ctx)).status,
    ).toBe(204);
    expect((await download(req(), ctx)).status).toBe(404);
  },
  30000,
);
