import { copyAndCheck, remove as removeObject } from "./storage";
import { createHash } from "node:crypto";
import { revalidateTag } from "next/cache";
import { it, expect, vi, afterAll } from "vitest";
import { readFileSync } from "node:fs";
import { makeSignature } from "better-auth/crypto";
import { allowed } from "@/modules/auth/auth.service";
import { cleanupRemoved } from "@/modules/document/document.service";
import { releaseSettledDocuments } from "@/modules/takedown/takedown.repository";
import {
  PATCH as patchAccount,
  POST as onboard,
} from "@/app/api/account/route";
import { GET as view } from "@/app/api/documents/[id]/view/route";
import { GET as health } from "@/app/api/health/route";
import { GET as myDocs } from "@/app/api/account/documents/route";
import { POST as resubmit } from "@/app/api/documents/[id]/resubmit/route";
import {
  GET as consentLogs,
  DELETE as withdraw,
} from "@/app/api/account/consent/route";
import { GET as exportData } from "@/app/api/account/export/route";
import { DELETE as deleteAccount } from "@/app/api/account/route";
import { POST as submitTakedown } from "@/app/api/takedown/route";
import { GET as adminTakedowns } from "@/app/api/admin/takedown/route";
import { PATCH as actTakedown } from "@/app/api/admin/takedown/[id]/route";
import { GET as myDisputes } from "@/app/api/account/disputes/route";
import { GET as myDisputeDetail } from "@/app/api/account/disputes/[id]/route";
import { POST as counterDispute } from "@/app/api/account/disputes/[id]/counter/route";
import { GET as adminOverview } from "@/app/api/admin/overview/route";
import { GET as adminStats } from "@/app/api/admin/stats/route";
import { GET as adminQueue } from "@/app/api/admin/documents/route";
import { GET as adminRequests } from "@/app/api/admin/requests/route";
import { GET as adminUsers } from "@/app/api/admin/users/route";
import {
  GET as userSanctions,
  POST as applySanction,
} from "@/app/api/admin/users/[id]/sanctions/route";
import { GET as adminUserDocuments } from "@/app/api/admin/users/[id]/documents/route";
import { DELETE as adminRemoveAvatar } from "@/app/api/admin/users/[id]/avatar/route";
import { POST as adminAddCourse } from "@/app/api/admin/courses/route";
import { PATCH as adminEditCourse } from "@/app/api/admin/courses/[slug]/route";
import { GET as detail } from "@/app/api/documents/[id]/route";
import { POST as upload } from "@/app/api/upload/route";
import { POST as confirm } from "@/app/api/upload/[id]/confirm/route";
import { GET as search } from "@/app/api/documents/route";
import {
  PATCH as review,
  DELETE as remove,
} from "@/app/api/documents/[id]/route";
import { GET as download } from "@/app/api/documents/[id]/download/route";
import { POST as report } from "@/app/api/documents/[id]/reports/route";
import { POST as restore } from "@/app/api/documents/[id]/restore/route";
import { GET as reports } from "@/app/api/admin/reports/route";
import { PATCH as resolve } from "@/app/api/admin/reports/[id]/route";
import {
  POST as beginAvatar,
  DELETE as deleteAvatar,
} from "@/app/api/account/avatar/route";
import { POST as confirmAvatar } from "@/app/api/account/avatar/confirm/route";
import { GET as getAvatar } from "@/app/api/users/[id]/avatar/route";
import { GET as maintenance } from "@/app/api/maintenance/route";
import { insertOfferings } from "@/db/offerings";
import { pruneRetainedLocks } from "@/modules/user/retained-lock";
import { db } from "@/db";
import * as vote from "@/app/api/documents/[id]/vote/route";
import * as bookmark from "@/app/api/documents/[id]/bookmark/route";
import { GET as state } from "@/app/api/documents/[id]/interaction/route";
import { GET as saved } from "@/app/api/account/bookmarks/route";
import { GET as requested } from "@/app/api/account/requests/route";
import * as demand from "@/app/api/courses/[slug]/request/route";
import { GET as ranking } from "@/app/api/leaderboard/route";
import { GET as catalog } from "@/app/api/courses/route";
import { GET as announced } from "@/app/api/announcements/route";
import { GET as announcedMedia } from "@/app/api/announcements/[id]/media/[mediaId]/route";
import { GET as myNotices } from "@/app/api/account/notices/route";
import { POST as seeNotices } from "@/app/api/account/notices/seen/route";
import {
  GET as adminAnnounced,
  POST as announce,
} from "@/app/api/admin/announcements/route";
import { POST as beginMedia } from "@/app/api/admin/announcements/media/route";
import {
  PATCH as editAnnouncement,
  DELETE as deleteAnnouncement,
} from "@/app/api/admin/announcements/[id]/route";
import { POST as sendFeedback } from "@/app/api/feedback/route";
import { POST as beginFeedbackImage } from "@/app/api/feedback/images/route";
import { GET as adminFeedback } from "@/app/api/admin/feedback/route";
import {
  PATCH as changeFeedback,
  DELETE as deleteFeedback,
} from "@/app/api/admin/feedback/[id]/route";
import { GET as feedbackImage } from "@/app/api/admin/feedback/[id]/images/[imageId]/route";
import { GET as securityReport } from "@/app/api/admin/security/route";
import { POST as postVisit } from "@/app/api/visit/route";
import { pruneVisits } from "@/modules/visit/visit.repository";
import type { AdminFeedback } from "@/lib/feedback";
import type { AccountNotices } from "@/lib/notices";
import type { SecurityReport } from "@/lib/security";
import {
  insertEvent,
  pruneSecurityLog,
} from "@/modules/security/security.repository";
import { syncTopRanks } from "@/modules/notice/notice.repository";
import { user, session, schools, categories, documents } from "@/db/schema";

// Luồng này có cơ sở dữ liệu thật nên ghi và đọc nhật ký thật.
vi.unmock("@/modules/security/security.repository");
vi.mock("next/cache", () => ({
  cacheLife: vi.fn(),
  cacheTag: vi.fn(),
  revalidateTag: vi.fn(),
}));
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
    copyAndCheck: vi.fn(async () => ({
      fileHash: crypto.randomUUID().replaceAll("-", "").repeat(2),
    })),
    copyObjectAndCheck: vi.fn(async () => ({ fileHash: "b".repeat(64) })),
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
    await db.$client.query(
      readFileSync(
        "src/db/migrations/0001_backend_audit_and_evidence.sql",
        "utf8",
      ),
    );
    await db.$client.query(
      readFileSync(
        "src/db/migrations/0002_drop_permission_evidence.sql",
        "utf8",
      ),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0003_storage_quota.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync(
        "src/db/migrations/0004_avatar_uploads_fk_and_indexes.sql",
        "utf8",
      ),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0005_bcnf.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0006_shared_courses.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0008_retained_locks.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync(
        "src/db/migrations/0009_download_dedupe_nicknames.sql",
        "utf8",
      ),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0010_nickname_changed_at.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0011_unique_document_hash.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0012_notices.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0013_security_and_feedback.sql", "utf8"),
    );
    await db.$client.query(
      readFileSync("src/db/migrations/0014_terms_v1_1.sql", "utf8"),
    );
    await db.insert(schools).values([
      { code: "UET", name: "ĐH Công nghệ" },
      { code: "HUS", name: "ĐH Khoa học Tự nhiên" },
    ]);
    await db.insert(categories).values([
      { type: "note", label: "Ghi chú" },
      { type: "lab", label: "Lab" },
    ]);
    await db.transaction((tx) =>
      insertOfferings(tx, [
        {
          slug: "test",
          name: "Toán",
          school: "UET",
          code: "T",
          credits: 3,
        },
      ]),
    );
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
    expect((await saved(req("student"), {})).status).toBe(403);
    expect((await saved(req(), {})).status).toBe(401);
    for (const role of ["student", "admin"]) {
      const result = await onboard(
        req(role, {
          school: "UET",
          nickname: role === "admin" ? "quan.ly" : role,
          faculty: "Khoa Công nghệ thông tin",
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
    const consentCount = async () =>
      (
        await db.$client.query(
          "select count(*)::int as c from consent_logs where user_id='student'",
        )
      ).rows[0].c;
    const consentsBefore = await consentCount();
    const patched = await patchAccount(
      req(
        "student",
        { faculty: "Khoa Công nghệ nông nghiệp", cohort: "K71" },
        "PATCH",
      ),
      {},
    );
    expect(await patched.json()).toMatchObject({
      faculty: "Khoa Công nghệ nông nghiệp",
      cohort: "K71",
      nickname: "student",
      ready: true,
    });
    expect(await consentCount()).toBe(consentsBefore);
    const rename = (nickname: string) =>
      patchAccount(req("admin", { nickname }, "PATCH"), {});
    const taken = await rename("STUDENT");
    expect(taken.status).toBe(409);
    expect(await taken.json()).toEqual({ error: "NICKNAME_TAKEN" });
    // Lần đặt đầu tiên không tính, đổi rồi thì phải đủ 7 ngày mới đổi tiếp.
    const renamed = await (await rename("quan.ly2")).json();
    expect(renamed.nickname).toBe("quan.ly2");
    expect(Date.parse(renamed.nicknameUnlockAt)).toBeGreaterThan(
      Date.now() + 6 * 86_400_000,
    );
    const early = await rename("quan.ly");
    expect(early.status).toBe(409);
    expect(await early.json()).toEqual({ error: "NICKNAME_COOLDOWN" });
    // Lưu lại hồ sơ mà giữ nguyên nickname thì được, và không tính lại ngày.
    const unchanged = await patchAccount(
      req("admin", { nickname: "quan.ly2", cohort: "K70" }, "PATCH"),
      {},
    );
    expect(await unchanged.json()).toMatchObject({
      nicknameUnlockAt: renamed.nicknameUnlockAt,
    });
    // Không lách được qua biểu mẫu thiết lập lần đầu.
    const setupAgain = await onboard(
      req("admin", {
        school: "UET",
        nickname: "quan.ly",
        faculty: "Khoa Công nghệ thông tin",
        cohort: "K70",
        terms: true,
        privacy: true,
      }),
      {},
    );
    expect(setupAgain.status).toBe(409);
    await db.$client.query(
      "update users set nickname_changed_at = now() - interval '7 days' where id = 'admin'",
    );
    // Hai yêu cầu cùng lúc cũng chỉ một cái đổi được.
    const race = await Promise.all([rename("quan.ly3"), rename("quan.ly4")]);
    expect(race.map(({ status }) => status).toSorted()).toEqual([200, 409]);
    await db.$client.query(
      "update users set nickname = 'quan.ly', nickname_changed_at = null where id = 'admin'",
    );
    // PostgreSQL không lưu được ký tự NUL, phải báo dữ liệu sai chứ không phải 500.
    expect(
      (await patchAccount(req("admin", { cohort: "K\u0000" }, "PATCH"), {}))
        .status,
    ).toBe(400);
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
    expect(
      (
        await upload(
          req("student", {
            courseSlug: "test",
            type: "slide",
            filename: "slides.pdf",
            sizeBytes: 100,
            title: "Slides",
            copyright: true,
          }),
          {},
        )
      ).status,
    ).toBe(400);
    const labCreated = await upload(
      req("student", {
        courseSlug: "test",
        type: "lab",
        filename: "lab.pdf",
        sizeBytes: 100,
        title: "Old lab",
        copyright: true,
      }),
      {},
    );
    expect(labCreated.status).toBe(201);
    const labJson = await labCreated.json();
    expect(labJson).not.toHaveProperty("evidenceUrl");
    expect(
      (
        await confirm(req("student", {}), {
          params: Promise.resolve({ id: labJson.id }),
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await review(
          req("admin", { status: "rejected", reason: "Old" }, "PATCH"),
          { params: Promise.resolve({ id: labJson.id }) },
        )
      ).status,
    ).toBe(200);
    await db.$client.query(
      "update documents set rejected_at = now() - interval '31 days' where id = $1",
      [labJson.id],
    );
    vi.stubEnv("CRON_SECRET", "cron-test-secret");
    const maintRes = await maintenance(
      new Request(origin + "/api/maintenance", {
        headers: { authorization: "Bearer cron-test-secret" },
      }),
      {},
    );
    expect(maintRes.status).toBe(200);
    expect(await maintRes.json()).toMatchObject({ rejectedCleaned: 1 });
    const [clearedLab] = await db
      .select({ objectKey: documents.objectKey })
      .from(documents)
      .where((await import("drizzle-orm")).eq(documents.id, labJson.id));
    expect(clearedLab).toEqual({ objectKey: null });
    const avatarOf = async (sizeBytes: number) =>
      (await beginAvatar(req("student", { filename: "a.png", sizeBytes }), {}))
        .status;
    expect(await avatarOf(2 * 1024 * 1024 + 1)).toBe(400);
    const avatarInit = await beginAvatar(
      req("student", { filename: "me.png", sizeBytes: 42 }),
      {},
    );
    expect(avatarInit.status).toBe(201);
    const { ticket } = await avatarInit.json();
    const avatarDone = await confirmAvatar(req("student", { ticket }), {});
    expect(avatarDone.status).toBe(200);
    expect((await avatarDone.json()).avatarUrl).toMatch(
      /^\/api\/users\/student\/avatar/,
    );
    expect(
      (
        await getAvatar(new Request(origin + "/api/users/student/avatar"), {
          params: Promise.resolve({ id: "student" }),
        })
      ).status,
    ).toBe(307);
    expect(
      (await deleteAvatar(req("student", undefined, "DELETE"), {})).status,
    ).toBe(204);
    expect(
      (
        await getAvatar(new Request(origin + "/api/users/student/avatar"), {
          params: Promise.resolve({ id: "student" }),
        })
      ).status,
    ).toBe(404);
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
    const pending = await queue("admin");
    expect(pending.headers.get("cache-control")).toBe("private, no-store");
    expect(pending.headers.has("vercel-cdn-cache-control")).toBe(false);
    expect(await pending.json()).toMatchObject([{ id, status: "pending" }]);
    const latest = await search(
      new Request(origin + "/api/documents?limit=10"),
      {},
    );
    expect(latest.headers.get("vercel-cdn-cache-control")).toContain(
      "s-maxage=10",
    );
    expect(await latest.json()).toEqual([]);
    expect((await download(req(), ctx)).status).not.toBe(200);
    expect((await detail(req(), ctx)).status).toBe(404);
    expect((await view(req(), ctx)).status).toBe(401);
    for (const role of ["student", "admin"])
      expect((await view(req(role), ctx)).status).toBe(200);
    for (const checks of [
      undefined,
      { readable: true, allowed: true, privacy: false },
      { readable: false, allowed: true, privacy: true },
      { readable: true, allowed: false, privacy: true },
    ]) {
      expect(
        (
          await review(
            req("admin", { status: "published", checks }, "PATCH"),
            ctx,
          )
        ).status,
      ).toBe(400);
    }
    const put = (role: string, value?: number) =>
      req(role, value === undefined ? undefined : { value }, "PUT");
    expect((await vote.PUT(put("admin", 1), ctx)).status).toBe(404);
    expect(
      (await review(req("student", { status: "published" }, "PATCH"), ctx))
        .status,
    ).toBe(403);
    expect(
      (
        await review(
          req(
            "admin",
            {
              status: "published",
              checks: { readable: true, allowed: true, privacy: true },
            },
            "PATCH",
          ),
          ctx,
        )
      ).status,
    ).toBe(200);
    const visible = await (await search(req(), {})).json();
    expect(visible).toMatchObject([{ id }]);
    expect(visible[0]).not.toHaveProperty("objectKey");
    expect(visible[0]).not.toHaveProperty("fileHash");
    expect(visible[0]).not.toHaveProperty("reviewerId");
    expect(visible[0]).toHaveProperty("downloadCount", 0);
    const publicDoc = await (await detail(req(), ctx)).json();
    expect(publicDoc).toMatchObject({ id, related: [], upvotes: 0 });
    expect(publicDoc).not.toHaveProperty("objectKey");
    expect((await vote.PUT(put("student", 1), ctx)).status).toBe(403);
    expect((await vote.PUT(put("admin", 0), ctx)).status).toBe(400);
    const course = { params: Promise.resolve({ slug: "test" }) };
    for (let i = 0; i < 2; i++) {
      expect((await demand.PUT(put("student"), course)).status).toBe(204);
      expect((await bookmark.PUT(put("admin"), ctx)).status).toBe(204);
      expect((await vote.PUT(put("admin", 1), ctx)).status).toBe(204);
    }
    expect(await (await catalog(req(), {})).json()).toMatchObject([
      { requestCount: 1 },
    ]);
    expect(await (await requested(req("student"), {})).json()).toMatchObject([
      { courseSlug: "test" },
    ]);
    const cancel = (actor: string) =>
      demand.DELETE(req(actor, undefined, "DELETE"), course);
    expect((await cancel("admin")).status).toBe(204);
    expect(await (await catalog(req(), {})).json()).toMatchObject([
      { requestCount: 1 },
    ]);
    expect((await cancel("student")).status).toBe(204);
    expect((await cancel("student")).status).toBe(204);
    expect(await (await requested(req("student"), {})).json()).toEqual([]);
    expect(await (await catalog(req(), {})).json()).toMatchObject([
      { requestCount: 0 },
    ]);
    expect((await demand.PUT(put("student"), course)).status).toBe(204);
    expect(await (await catalog(req(), {})).json()).toMatchObject([
      { requestCount: 1 },
    ]);
    expect(
      vi
        .mocked(revalidateTag)
        .mock.calls.filter(([tag]) => tag === "course-demand"),
    ).toHaveLength(3);
    expect(await (await saved(req("admin"), {})).json()).toMatchObject([
      { id },
    ]);
    expect(await (await saved(req("student"), {})).json()).toEqual([]);
    expect(await (await state(req("admin"), ctx)).json()).toEqual({
      vote: 1,
      isOwn: false,
      bookmarked: true,
    });
    expect((await adminUsers(req("student"), {})).status).toBe(403);
    const accountRequest = new Request(origin + "/api/admin/users", {
      headers: req("admin").headers,
    });
    const accounts = await (await adminUsers(accountRequest, {})).json();
    expect(accounts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: "student",
          showOnLeaderboard: false,
          currentTermPoints: 6,
        }),
        expect.objectContaining({ id: "admin", currentTermPoints: 0 }),
      ]),
    );
    const board = async () => (await (await ranking(req(), {})).json()).entries;
    expect(await board()).toEqual([]);
    await db.$client.query(
      "update users set show_on_leaderboard=true where id='student'",
    );
    expect(await board()).toMatchObject([
      { rank: 1, userId: "student", points: 6 },
    ]);
    // Quản trị viên xem được tài liệu của từng người, kèm số liệu.
    const documentsOf = (role: string | undefined, id: string) =>
      adminUserDocuments(req(role), { params: Promise.resolve({ id }) });
    expect((await documentsOf(undefined, "student")).status).toBe(401);
    expect((await documentsOf("student", "student")).status).toBe(403);
    const owned = await (await documentsOf("admin", "student")).json();
    const { rows: stored } = await db.$client.query(
      "select id, download_count from documents where uploader_id='student' and status<>'uploading'",
    );
    expect(owned.map(({ id }: { id: string }) => id).toSorted()).toEqual(
      stored.map((row) => row.id).toSorted(),
    );
    // Một upvote và một lượt lưu của người khác, ở đúng một tài liệu.
    const sum = (key: string) =>
      owned.reduce((n: number, row: Record<string, number>) => n + row[key], 0);
    expect([sum("upvotes"), sum("downvotes"), sum("bookmarks")]).toEqual([
      1, 0, 1,
    ]);
    expect(sum("downloads")).toBe(
      stored.reduce((n, row) => n + Number(row.download_count), 0),
    );
    expect(JSON.stringify(owned)).not.toMatch(/objectKey|email|@/);
    expect(await (await documentsOf("admin", "khong-co")).json()).toEqual([]);
    // Thông báo của tài khoản: gộp theo tài liệu, hạng so mỗi lần chạy cron.
    const notices = async (role: string) =>
      (await (await myNotices(req(role), {})).json()) as AccountNotices;
    const kindsOf = async (role: string) =>
      (await notices(role)).items.map(({ kind }) => kind);
    expect((await myNotices(req(), {})).status).toBe(401);
    expect(await syncTopRanks()).toEqual({ rankEntered: 1, rankLeft: 0 });
    expect(await syncTopRanks()).toEqual({ rankEntered: 0, rankLeft: 0 });
    const mine = await notices("student");
    expect(mine.seenAt).toBeNull();
    expect(mine.items.filter(({ kind }) => kind === "upvotes")).toMatchObject([
      { documentId: id, count: 1 },
    ]);
    expect(mine.items.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(["approved", "rankEntered", "upvotes"]),
    );
    expect(JSON.stringify(mine)).not.toContain("quan.ly2");
    expect(await kindsOf("admin")).toEqual([]);
    const see = (seenAt: string) =>
      seeNotices(req("student", { seenAt }), {}).then(({ status }) => status);
    expect(await see("2999-01-01T00:00:00.000Z")).toBe(204);
    const firstSeen = (await notices("student")).seenAt!;
    expect(Date.parse(firstSeen)).toBeLessThanOrEqual(Date.now() + 5000);
    expect(await see("2001-01-01T00:00:00.000Z")).toBe(204);
    expect((await notices("student")).seenAt).toBe(firstSeen);
    expect(await see("sai")).toBe(400);
    const showName = (isShown: boolean) =>
      db.$client.query(
        "update users set show_on_leaderboard=$1 where id='student'",
        [isShown],
      );
    // Tự ẩn tên thì rời bảng, nhưng không báo là rớt hạng.
    await showName(false);
    expect(await syncTopRanks()).toEqual({ rankEntered: 0, rankLeft: 1 });
    expect((await kindsOf("student")).join()).not.toContain("rank");
    await showName(true);
    expect(await syncTopRanks()).toEqual({ rankEntered: 1, rankLeft: 0 });
    await db.$client.query(
      "update documents set status='hidden',hidden_at=now(),hidden_reason='Kiểm tra' where uploader_id='student' and status='published'",
    );
    expect(await syncTopRanks()).toEqual({ rankEntered: 0, rankLeft: 1 });
    expect(await kindsOf("student")).toEqual(
      expect.arrayContaining(["hidden", "rankDropped"]),
    );
    expect(await kindsOf("student")).not.toContain("upvotes");
    await db.$client.query(
      "update documents set status='published',hidden_at=null,hidden_reason=null where uploader_id='student' and status='hidden'",
    );

    // Thông báo của web: nháp và hẹn giờ không lọt ra ngoài.
    const listed = async () =>
      (await (await announced(req(), {})).json()) as object[];
    const draft = {
      title: "Bảo trì",
      body: "Tạm dừng 10 phút.",
      category: "maintenance",
      isPinned: false,
      link: null,
      media: [],
      publishedAt: null,
      expiresAt: null,
    };
    expect((await announce(req("student", draft), {})).status).toBe(403);
    const made = await announce(req("admin", draft), {});
    expect(made.status).toBe(201);
    const notice = { params: Promise.resolve({ id: (await made.json()).id }) };
    const change = async (next: object) =>
      (
        await editAnnouncement(
          req("admin", { ...draft, ...next }, "PATCH"),
          notice,
        )
      ).status;
    expect(await listed()).toEqual([]);
    const soon = new Date(Date.now() + 3600_000).toISOString();
    expect(await change({ publishedAt: soon })).toBe(200);
    expect(await listed()).toEqual([]);
    expect(await change({ publishedAt: "now", expiresAt: soon })).toBe(200);
    expect(await listed()).toMatchObject([{ title: "Bảo trì", media: [] }]);
    expect(
      await change({ publishedAt: soon, expiresAt: "2001-01-01T00:00:00Z" }),
    ).toBe(400);
    expect(
      await change({ link: { label: "Xem", url: "javascript:alert(1)" } }),
    ).toBe(400);
    const pickMedia = (role: string, filename: string, sizeBytes = 100) =>
      beginMedia(req(role, { filename, sizeBytes }), {});
    const sendMedia = async (filename: string) => {
      const { ticket } = await (await pickMedia("admin", filename)).json();
      return { ticket: ticket as string, alt: filename };
    };
    expect((await pickMedia("student", "a.webp")).status).toBe(403);
    expect((await pickMedia("admin", "a.webp", 6_000_000)).status).toBe(400);
    expect((await pickMedia("admin", "a.mp4", 6_000_000)).status).toBe(201);
    expect((await pickMedia("admin", "a.mp4", 60_000_000)).status).toBe(400);

    const mediaOf = async () => {
      const list = await (await adminAnnounced(req("admin"), {})).json();
      return list[0].media as { id: string; kind: string; alt: string }[];
    };
    const read = async (role?: string) => {
      const { id } = await notice.params;
      const [firstMedia] = await mediaOf();
      const params = Promise.resolve({ id, mediaId: firstMedia!.id });
      return (await announcedMedia(req(role), { params })).status;
    };
    expect(
      await change({
        media: [await sendMedia("a.webp"), await sendMedia("b.jpg")],
      }),
    ).toBe(200);
    expect(await read()).toBe(401);
    expect(await read("student")).toBe(403);
    expect(await read("admin")).toBe(307);
    // Đổi thứ tự, thêm một ảnh vào giữa, ảnh cũ giữ nguyên id.
    const [firstMedia, secondMedia] = await mediaOf();
    expect(
      await change({
        publishedAt: "now",
        media: [
          { id: secondMedia!.id, alt: "b" },
          await sendMedia("c.png"),
          { id: firstMedia!.id, alt: "a" },
        ],
      }),
    ).toBe(200);
    expect(await mediaOf()).toMatchObject([
      { id: secondMedia!.id, alt: "b" },
      { alt: "c.png", kind: "image" },
      { id: firstMedia!.id, alt: "a" },
    ]);
    expect(await read()).toBe(307);
    expect(JSON.stringify(await listed())).not.toMatch(
      /"key"|authorId|mediaBytes|admin/,
    );
    // Video đứng một mình, không trộn với ảnh, không lặp tệp.
    const video = await sendMedia("a.mp4");
    expect(
      await change({ media: [video, { id: firstMedia!.id, alt: "" }] }),
    ).toBe(400);
    expect(
      await change({
        media: [
          { id: firstMedia!.id, alt: "" },
          { id: firstMedia!.id, alt: "" },
        ],
      }),
    ).toBe(400);
    const twice = await sendMedia("d.webp");
    expect(await change({ media: [twice, twice] })).toBe(400);
    expect(
      await change({ media: [{ id: crypto.randomUUID(), alt: "" }] }),
    ).toBe(400);
    vi.mocked(removeObject).mockClear();
    expect(
      await change({ publishedAt: "now", media: [await sendMedia("a.webm")] }),
    ).toBe(200);
    expect(await mediaOf()).toMatchObject([{ kind: "video" }]);
    // Ba ảnh cũ bị dọn cùng tệp tạm của video.
    expect(removeObject).toHaveBeenCalledTimes(4);
    // Vé của ảnh đại diện không dùng được cho thông báo.
    const { ticket: avatarTicket } = await (
      await beginAvatar(req("admin", { filename: "a.png", sizeBytes: 100 }), {})
    ).json();
    expect(await change({ media: [{ ticket: avatarTicket, alt: "" }] })).toBe(
      400,
    );
    await db.$client.query("delete from avatar_uploads where user_id='admin'");
    vi.mocked(removeObject).mockClear();
    const erase = () =>
      deleteAnnouncement(req("admin", undefined, "DELETE"), notice);
    expect((await erase()).status).toBe(204);
    expect(removeObject).toHaveBeenCalledWith(
      expect.stringMatching(/^announcements\/.+\.webm$/),
    );
    expect((await erase()).status).toBe(404);
    expect(await listed()).toEqual([]);
    await db.$client.query("update votes set voted_at='2001-01-01'");
    await vote.PUT(put("admin", 1), ctx);
    expect(await board()).toMatchObject([{ points: 5 }]);
    await vote.PUT(put("admin", -1), ctx);
    expect(await board()).toMatchObject([{ points: 4 }]);
    await db.$client.query(
      "update users set lock=jsonb_build_object('level','permanent') where id='admin'",
    );
    expect(await board()).toMatchObject([{ points: 5 }]);
    expect(await (await search(req(), {})).json()).toMatchObject([
      { upvotes: 0, downvotes: 0 },
    ]);
    expect((await vote.PUT(put("admin", 1), ctx)).status).toBe(403);
    expect((await saved(req("admin"), {})).status).toBe(200);
    expect((await requested(req("admin"), {})).status).toBe(200);
    expect(
      (await patchAccount(req("admin", { cohort: "K72" }, "PATCH"), {})).status,
    ).toBe(403);
    expect(
      (
        await patchAccount(
          req("admin", { showOnLeaderboard: false }, "PATCH"),
          {},
        )
      ).status,
    ).toBe(200);
    await db.$client.query("update users set lock=null where id='admin'");
    expect(await (await search(req(), {})).json()).toMatchObject([
      { upvotes: 0, downvotes: 1 },
    ]);
    const del = req("admin", undefined, "DELETE");
    expect((await vote.DELETE(del, ctx)).status).toBe(204);
    expect((await bookmark.DELETE(del, ctx)).status).toBe(204);
    expect(
      (await demand.DELETE(req("student", undefined, "DELETE"), course)).status,
    ).toBe(204);
    expect(await (await state(req("admin"), ctx)).json()).toEqual({
      vote: null,
      isOwn: false,
      bookmarked: false,
    });
    const viewed = await view(req(), ctx);
    expect(viewed.status).toBe(200);
    const viewUrl = new URL((await viewed.json()).url).searchParams;
    expect(viewUrl.get("response-cache-control")).toBe("private, no-store");
    expect(viewUrl.get("X-Amz-Expires")).toBe("60");
    expect(viewUrl.get("response-content-disposition")).toBe("inline");
    expect((await download(req(), ctx)).status).toBe(200);
    const afterDownload = await (await search(req(), {})).json();
    expect(afterDownload[0]).toHaveProperty("downloadCount", 1);
    // Khách tải lại không tăng, mỗi tài khoản chỉ thêm đúng một lượt.
    const downloads = async () =>
      (
        await db.$client.query(
          "select download_count as n from documents where id=$1",
          [id],
        )
      ).rows[0].n;
    expect((await download(req(), ctx)).status).toBe(200);
    expect(await downloads()).toBe(1);
    await Promise.all(
      Array.from({ length: 5 }, () => download(req("student"), ctx)),
    );
    expect(await downloads()).toBe(2);
    await download(req("admin"), ctx);
    await download(req("student"), ctx);
    expect(await downloads()).toBe(3);
    expect(
      (
        await report(
          req("student", { reason: "other", details: "Duplicate" }),
          ctx,
        )
      ).status,
    ).toBe(201);
    expect((await reports(req("student"), {})).status).toBe(403);
    const [open] = await (await reports(req("admin"), {})).json();
    expect(open).toMatchObject({ status: "open", documentId: id });
    expect(open).not.toHaveProperty("reporterId");
    const reportCtx = { params: Promise.resolve({ id: open.id }) };
    const finish = (role: string) =>
      resolve(
        req(role, { status: "resolved", resolutionNote: "Checked" }, "PATCH"),
        reportCtx,
      );
    expect((await finish("student")).status).toBe(403);
    expect((await finish("admin")).status).toBe(200);
    expect((await finish("admin")).status).toBe(409);
    expect(await (await reports(req("admin"), {})).json()).toEqual([]);
    expect(
      (
        await review(
          req("admin", { status: "hidden", reason: "Review" }, "PATCH"),
          ctx,
        )
      ).status,
    ).toBe(200);
    expect((await download(req(), ctx)).status).toBe(404);
    expect((await view(req(), ctx)).status).toBe(404);
    for (const role of ["student", "admin"])
      expect((await view(req(role), ctx)).status).toBe(200);
    expect(await board()).toEqual([]);
    const restorable = async () => {
      const request = new Request(
        origin + "/api/admin/documents?status=restorable",
        { headers: req("admin").headers },
      );
      const response = await adminQueue(request, {});
      expect(response.status).toBe(200);
      return (await response.json()).map((row: { id: string }) => row.id);
    };
    expect(await restorable()).toContain(id);
    expect((await restore(req("student", {}), ctx)).status).toBe(403);
    expect((await restore(req("admin", {}), ctx)).status).toBe(200);
    expect(await restorable()).not.toContain(id);
    expect(await board()).toMatchObject([{ points: 5 }]);
    expect(
      (await remove(req("student", undefined, "DELETE"), ctx)).status,
    ).toBe(204);
    expect((await download(req(), ctx)).status).toBe(404);
    expect((await detail(req(), ctx)).status).toBe(404);
    expect((await view(req("student"), ctx)).status).toBe(404);
    const keyOf = async (documentId: string) =>
      (
        await db.$client.query("select object_key from documents where id=$1", [
          documentId,
        ])
      ).rows[0].object_key;
    expect(await keyOf(id)).toBeNull();
    expect(await board()).toEqual([]);
    const attempt = (sizeBytes: number) =>
      upload(
        req("admin", {
          courseSlug: "test",
          type: "note",
          filename: "a.md",
          sizeBytes,
          title: "Quota",
          copyright: true,
        }),
        {},
      );
    expect((await attempt(25 * 1024 * 1024 + 1)).status).toBe(400);
    const fill = async (owner: string, n: number) =>
      db.$client.query(
        "insert into avatar_uploads(token,user_id,size_bytes) select gen_random_uuid(),$1,5000000 from generate_series(1,$2::int)",
        [owner, n],
      );
    await db.insert(user).values({
      id: "other",
      name: "other",
      email: "other@vnu.edu.vn",
      emailVerified: true,
    });
    await fill("other", 700);
    expect(await (await attempt(1)).json()).toMatchObject({
      storageWarning: true,
    });
    await fill("other", 200);
    expect((await attempt(1)).status).toBe(507);
    await db.$client.query("delete from avatar_uploads where user_id='other'");
    await db.$client.query(
      "insert into documents(id,title,course_slug,type,uploader_id,size_bytes,extension,object_key,status,uploaded_at) select gen_random_uuid(),'Stored','test','note','admin',5000000,'md','stored/'||gen_random_uuid(),'published',now()-interval '2 days' from generate_series(1,49)",
    );
    expect(await (await attempt(5000000)).json()).toMatchObject({
      error: "ACCOUNT_STORAGE_LIMIT",
    });
    await db.$client.query(
      "delete from documents where uploader_id='admin' and title='Stored'",
    );
    await fill("admin", 8);
    const results = await Promise.all([attempt(1), attempt(1)]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 429]);
    await fill("other", 900);
    await db.$client.query(
      "update avatar_uploads set created_at=now()-interval '25 minutes' where user_id='other'",
    );
    expect(
      (
        await upload(
          req("student", {
            courseSlug: "test",
            type: "note",
            filename: "after-expiry.md",
            sizeBytes: 1,
            title: "After expiry",
            copyright: true,
          }),
          {},
        )
      ).status,
    ).toBe(201);
    await db.$client.query(
      "delete from avatar_uploads where user_id in ('admin','other')",
    );
    // Malformed temporary lock unlockAt must not crash leaderboard SQL.
    await db.$client.query(
      "update users set lock=jsonb_build_object('level','temporary','unlockAt','') where id='admin'",
    );
    expect((await ranking(req(), {})).status).toBe(200);
    await db.$client.query("update users set lock=null where id='admin'");
    for (let i = 0; i < 2; i++)
      expect(
        (await withdraw(req("student", undefined, "DELETE"), {})).status,
      ).toBe(204);
    expect((await saved(req("student"), {})).status).toBe(403);
    expect((await search(req("student"), {})).status).toBe(200);
    const logs = await db.$client.query(
      "select action from consent_logs where user_id='student' and doc_type='privacy' order by created_at",
    );
    expect(logs.rows.map((r) => r.action)).toEqual(["accepted", "withdrawn"]);
    const again = await onboard(
      req("student", {
        school: "UET",
        nickname: "student",
        faculty: "Khoa Công nghệ thông tin",
        cohort: "K70",
        terms: true,
        privacy: true,
      }),
      {},
    );
    expect(await again.json()).toMatchObject({
      ready: true,
      showOnLeaderboard: false,
    });
    // Health endpoint
    const healthRes = await health();
    expect(healthRes.status).toBe(200);
    expect(await healthRes.json()).toEqual({ status: "ok", db: "ok" });

    // My documents & resubmit rejected
    const dupInit = await upload(
      req("student", {
        courseSlug: "test",
        type: "note",
        filename: "dup.md",
        sizeBytes: 10,
        title: "Dup note",
        copyright: true,
        pageCount: 2,
      }),
      {},
    );
    expect(dupInit.status).toBe(201);
    let { id: dupId } = await dupInit.json();
    const hash = createHash("sha256").update("identical").digest("hex");
    const twin = crypto.randomUUID();
    await db.$client.query(
      "insert into documents(id,title,course_slug,type,uploader_id,size_bytes,extension) values($1,'Second','test','note','student',10,'md')",
      [twin],
    );
    vi.mocked(copyAndCheck)
      .mockResolvedValueOnce({ fileHash: hash })
      .mockResolvedValueOnce({ fileHash: hash });
    const confirmResults = await Promise.all(
      [dupId, twin].map((id) =>
        confirm(req("student", {}), { params: Promise.resolve({ id }) }),
      ),
    );
    expect(confirmResults.map((r) => r.status).sort()).toEqual([200, 409]);
    const loser = confirmResults[0].status === 409 ? dupId : twin;
    expect(removeObject).toHaveBeenCalledWith("tmp/" + loser);
    expect(removeObject).toHaveBeenCalledWith(
      expect.stringContaining("documents/" + loser + "/"),
    );
    expect(await confirmResults.find((r) => r.status === 409)!.json()).toEqual({
      error: "FILE_PENDING",
    });
    const preflight = await upload(
      req("student", {
        courseSlug: "test",
        type: "note",
        filename: "renamed.md",
        sizeBytes: 10,
        title: "Same",
        copyright: true,
        sha256: hash,
      }),
      {},
    );
    expect(preflight.status).toBe(409);
    expect(await preflight.json()).toEqual({ error: "FILE_PENDING" });
    const dupConfirm = await confirmResults
      .find((r) => r.status === 200)!
      .json();
    dupId = dupConfirm.id;
    const dupCtx = { params: Promise.resolve({ id: dupId }) };
    expect(dupConfirm).toMatchObject({
      id: dupId,
      status: "pending",
    });
    expect(
      (
        await review(
          req("admin", { status: "rejected", reason: "Fix title" }, "PATCH"),
          dupCtx,
        )
      ).status,
    ).toBe(200);
    const ownList = await (await myDocs(req("student"), {})).json();
    expect(ownList.find((x: { id: string }) => x.id === dupId)).toMatchObject({
      status: "rejected",
      rejectionReason: "Fix title",
      hasFile: true,
    });
    const resubmitted = await resubmit(
      req(
        "student",
        {
          title: "Dup note fixed",
          courseSlug: "test",
          type: "note",
          copyright: true,
          tags: ["fixed"],
        },
        "POST",
      ),
      dupCtx,
    );
    expect(resubmitted.status).toBe(200);
    expect(await resubmitted.json()).toMatchObject({
      id: dupId,
      status: "pending",
    });
    expect(
      (
        await review(
          req(
            "admin",
            {
              status: "published",
              checks: { readable: true, allowed: true, privacy: true },
            },
            "PATCH",
          ),
          dupCtx,
        )
      ).status,
    ).toBe(200);

    // Public takedown Track B -> hide -> uploader dispute view -> counter -> restore
    const tdRes = await submitTakedown(
      new Request(origin + "/api/takedown", {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify({
          track: "B",
          documentId: dupId,
          requesterType: "rights_holder",
          requester: {
            name: "Author A",
            address: "Hanoi",
            email: "author@example.org",
            phone: "0912345678",
            idNumber: "001234567890",
          },
          reason: "Copyright claim",
          evidence: ["proof-1"],
          commitment: true,
        }),
      }),
      {},
    );
    expect(tdRes.status).toBe(201);
    const { id: tdId } = await tdRes.json();
    const tdCtx = { params: Promise.resolve({ id: tdId }) };
    expect((await adminTakedowns(req("student"), {})).status).toBe(403);
    expect(await (await adminTakedowns(req("admin"), {})).json()).toMatchObject(
      [{ id: tdId, status: "received", track: "B" }],
    );
    // Tủ tài liệu chỉ báo khi hồ sơ đã được xét, chưa ai xét thì vẫn xóa được.
    const isDisputed = async (id: string) =>
      (await (await myDocs(req("student"), {})).json()).find(
        (row: { id: string }) => row.id === id,
      ).hasOpenTakedown;
    expect(await isDisputed(dupId)).toBe(false);
    const hiddenTd = await actTakedown(
      req("admin", { action: "hide", notified: true }, "PATCH"),
      tdCtx,
    );
    expect(hiddenTd.status).toBe(200);
    expect((await hiddenTd.json()).counterDeadlineAt).toBeTruthy();
    // Chưa hết hạn phản đối thì chưa gỡ hẳn được.
    expect(
      (await actTakedown(req("admin", { action: "remove" }, "PATCH"), tdCtx))
        .status,
    ).toBe(409);
    expect(await isDisputed(dupId)).toBe(true);
    expect(await isDisputed(id)).toBe(false);
    // Uploader cannot delete disputed document
    expect(
      (await remove(req("student", undefined, "DELETE"), dupCtx)).status,
    ).toBe(404);
    expect(await (await myDisputes(req("student"), {})).json()).toMatchObject([
      { id: tdId, status: "hidden", requesterType: "rights_holder" },
    ]);
    const disputeView = await (
      await myDisputeDetail(req("student"), tdCtx)
    ).json();
    expect(disputeView.evidence).toEqual(["proof-1"]);
    expect(disputeView.requesterType).toBe("rights_holder");
    expect(disputeView).not.toHaveProperty("requester");
    const counterRes = await counterDispute(
      req("student", {
        party: {
          name: "Student",
          address: "Hanoi",
          email: "student@vnu.edu.vn",
          phone: "0987654321",
          idNumber: "001122334455",
        },
        statement: "Original notes",
        evidence: ["draft-1"],
        commitment: true,
      }),
      tdCtx,
    );
    expect(counterRes.status).toBe(200);
    expect((await counterRes.json()).status).toBe("countered");
    expect(
      (
        await actTakedown(
          req(
            "admin",
            { action: "restore", resolutionNote: "Valid counter" },
            "PATCH",
          ),
          tdCtx,
        )
      ).status,
    ).toBe(200);
    const docStatus = async () =>
      (
        await db.$client.query("select status from documents where id=$1", [
          dupId,
        ])
      ).rows[0].status;
    expect(await docStatus()).toBe("published");

    // Bài chỉ lên lại khi đóng xong hồ sơ cuối cùng, và không bao giờ sau khi gỡ hẳn.
    const claims: string[] = [];
    for (let i = 0; i < 3; i++) {
      const claim = await submitTakedown(
        new Request(origin + "/api/takedown", {
          method: "POST",
          headers: { origin, "Content-Type": "application/json" },
          body: JSON.stringify({
            track: "A",
            documentId: dupId,
            reason: `Emergency leak ${i}`,
          }),
        }),
        {},
      );
      claims.push((await claim.json()).id);
    }
    const act = (claimId: string, action: string) =>
      actTakedown(
        req("admin", { action, resolutionNote: "Checked" }, "PATCH"),
        { params: Promise.resolve({ id: claimId }) },
      );
    const claimStatus = async (claimId: string) =>
      (
        await db.$client.query(
          "select status from takedown_requests where id=$1",
          [claimId],
        )
      ).rows[0].status;
    for (const claim of claims)
      expect((await act(claim, "hide")).status).toBe(200);
    expect((await act(claims[0], "restore")).status).toBe(200);
    expect(await restorable()).not.toContain(dupId);
    expect(await claimStatus(claims[0])).toBe("restored");
    expect(await docStatus()).toBe("hidden");
    await db.$client.query(
      "update documents set status='removed' where id=$1",
      [dupId],
    );
    expect((await act(claims[1], "restore")).status).toBe(200);
    expect((await act(claims[2], "restore")).status).toBe(200);
    expect(await claimStatus(claims[2])).toBe("restored");
    expect(await docStatus()).toBe("removed");
    await db.$client.query(
      "update documents set status='published', hidden_at=null, hidden_reason=null where id=$1",
      [dupId],
    );

    // Admin overview, courses, requests, users, sanctions, avatar removal
    expect((await adminOverview(req("student"), {})).status).toBe(403);
    expect(await (await adminOverview(req("admin"), {})).json()).toMatchObject({
      publishedDocuments: 1,
      openTakedowns: 0,
      queue: { cases: [] },
    });
    expect((await adminStats(req("student"), {})).status).toBe(403);
    expect((await adminStats(req(), {})).status).toBe(401);
    const numbers = await (await adminStats(req("admin"), {})).json();
    expect(numbers).toMatchObject({ documents: 1, courses: 1 });
    expect(numbers.weeks).toHaveLength(12);
    expect(numbers.weeks[11]).toMatchObject({ total: 1 });
    expect(numbers.schools).toEqual([{ school: "UET", count: 1 }]);
    expect(numbers.types).toHaveLength(1);
    expect(numbers.members).toBeGreaterThan(0);
    expect(numbers.weeks[11].members).toBe(numbers.members);
    expect(numbers.statuses).toContainEqual({ status: "published", count: 1 });
    expect(JSON.stringify(numbers)).not.toContain("@");
    expect((await adminQueue(req("student"), {})).status).toBe(403);
    expect((await adminQueue(req("admin"), {})).status).toBe(200);
    expect(
      (
        await adminAddCourse(
          req("admin", {
            slug: "hus-mat101",
            code: "MAT101",
            name: "Giải tích 1",
            school: "HUS",
            credits: 3,
            semesters: ["HK1"],
            aliases: ["GT1"],
          }),
          {},
        )
      ).status,
    ).toBe(201);
    expect(
      (
        await adminEditCourse(
          req("admin", { aliases: ["GT1", "Giai tich"] }, "PATCH"),
          { params: Promise.resolve({ slug: "hus-mat101" }) },
        )
      ).status,
    ).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("course-catalog", { expire: 0 });
    expect(
      vi
        .mocked(revalidateTag)
        .mock.calls.filter(([tag]) => tag === "course-catalog"),
    ).toHaveLength(2);
    await db.$client.query(
      "insert into document_requests(user_id,course_slug) values('student','test') on conflict do nothing",
    );
    expect(await (await adminRequests(req("admin"), {})).json()).toMatchObject([
      { slug: "test", requestCount: 1, lastRequestedAt: expect.any(String) },
    ]);
    expect((await adminUsers(req("admin"), {})).status).toBe(200);
    // Admin cannot lock themselves
    expect(
      (
        await applySanction(
          req("admin", { level: "permanent", reason: "Self" }),
          { params: Promise.resolve({ id: "admin" }) },
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await applySanction(
          req("admin", { level: "warning", reason: "First notice" }),
          { params: Promise.resolve({ id: "student" }) },
        )
      ).status,
    ).toBe(201);
    expect(
      await (
        await userSanctions(req("admin"), {
          params: Promise.resolve({ id: "student" }),
        })
      ).json(),
    ).toHaveLength(1);
    expect(
      (
        await adminRemoveAvatar(req("admin", undefined, "DELETE"), {
          params: Promise.resolve({ id: "student" }),
        })
      ).status,
    ).toBe(204);
    expect(
      (
        await adminRemoveAvatar(req("admin", undefined, "DELETE"), {
          params: Promise.resolve({ id: "missing-user" }),
        })
      ).status,
    ).toBe(404);

    // Consent history GET & personal data export
    expect(
      (await (await consentLogs(req("student"), {})).json()).length,
    ).toBeGreaterThanOrEqual(4);
    const exported = await (await exportData(req("student"), {})).json();
    expect(exported.profile.id).toBe("student");
    expect(exported.consentLogs.length).toBeGreaterThanOrEqual(4);

    const addDocument = async (
      values: Partial<typeof documents.$inferInsert>,
    ) => {
      const [row] = await db
        .insert(documents)
        .values({
          title: "Bài thử",
          courseSlug: "test",
          type: "note",
          uploaderId: "student",
          sizeBytes: 1,
          extension: "md",
          objectKey: "documents/" + crypto.randomUUID(),
          ...values,
        })
        .returning({ id: documents.id });
      return row.id;
    };
    const readDocument = async (documentId: string) =>
      (
        await db.$client.query(
          "select status, uploader_id, object_key, file_hash from documents where id=$1",
          [documentId],
        )
      ).rows[0];
    const removeAs = async (actor: string, documentId: string) =>
      (
        await remove(req(actor, undefined, "DELETE"), {
          params: Promise.resolve({ id: documentId }),
        })
      ).status;
    const openCase = async (documentId: string, reason: string) => {
      const response = await submitTakedown(
        req("", { track: "A", documentId, reason }),
        {},
      );
      return (await response.json()).id as string;
    };

    // Bài bị từ chối rồi được gửi lại thành bài mới thì vẫn xóa được bài cũ.
    const sameHash = "c".repeat(64);
    const current = await addDocument({
      status: "published",
      approvedAt: new Date(),
      fileHash: sameHash,
      uploaderId: "admin",
    });
    const addRejected = () =>
      addDocument({
        status: "rejected",
        rejectedAt: new Date(),
        fileHash: sameHash,
      });
    expect(await removeAs("student", await addRejected())).toBe(204);
    const rejectedTwice = [await addRejected(), await addRejected()];

    await db.$client.query("delete from rate_limits");
    // Bác hồ sơ cuối cùng cũng phải đưa bài đã được khôi phục lên lại.
    const shared = await addDocument({
      status: "published",
      approvedAt: new Date(),
    });
    const [hiddenCase, waitingCase] = [
      await openCase(shared, "Hồ sơ một"),
      await openCase(shared, "Hồ sơ hai"),
    ];
    expect((await act(hiddenCase, "hide")).status).toBe(200);
    expect((await act(hiddenCase, "restore")).status).toBe(200);
    expect((await readDocument(shared)).status).toBe("hidden");
    expect((await act(waitingCase, "dismiss")).status).toBe(200);
    expect((await readDocument(shared)).status).toBe("published");
    // Bài đã kẹt ẩn từ trước thì lượt dọn hằng ngày đưa lên lại.
    await db.$client.query(
      "update documents set status='hidden', hidden_reason='Hồ sơ một', hidden_at=(select hidden_at from takedown_requests where id=$2) where id=$1",
      [shared, hiddenCase],
    );
    expect(await releaseSettledDocuments()).toEqual({ released: 1 });
    expect((await readDocument(shared)).status).toBe("published");
    // Bài do quản trị viên ẩn riêng thì bác hồ sơ không làm nó hiện lại.
    const otherCase = await openCase(shared, "Hồ sơ ba");
    expect(
      (
        await review(
          req("admin", { status: "hidden", reason: "Kiểm tra" }, "PATCH"),
          { params: Promise.resolve({ id: shared }) },
        )
      ).status,
    ).toBe(200);
    expect((await act(otherCase, "dismiss")).status).toBe(200);
    expect((await readDocument(shared)).status).toBe("hidden");

    expect(await releaseSettledDocuments()).toEqual({ released: 0 });

    // Kho không xóa được ảnh đại diện thì chưa xóa tài khoản, để làm lại được.
    const storedAvatar = async () =>
      (
        await db.$client.query(
          "select avatar_key from users where id='student'",
        )
      ).rows[0]?.avatar_key;
    await db.$client.query(
      "update users set avatar_key='avatars/thu' where id='student'",
    );
    vi.mocked(removeObject).mockRejectedValue(new Error("R2"));
    const eraseStudent = () =>
      deleteAccount(req("student", { documents: "delete" }, "DELETE"), {});
    expect((await eraseStudent()).status).toBe(500);
    expect(
      (
        await adminRemoveAvatar(req("admin", undefined, "DELETE"), {
          params: Promise.resolve({ id: "student" }),
        })
      ).status,
    ).toBe(500);
    expect(await storedAvatar()).toBe("avatars/thu");

    // Kho lỗi lúc xóa tài khoản thì khóa tệp phải còn để lượt dọn sau xóa tiếp.
    const stuckKey = "documents/kho-loi";
    const stuck = await addDocument({
      status: "published",
      approvedAt: new Date(),
      objectKey: stuckKey,
    });
    const unfinished = await addDocument({ objectKey: null });
    vi.mocked(removeObject).mockImplementation(async (key) => {
      if (key === stuckKey) throw new Error("R2");
    });

    // Open a fresh takedown then delete student account -> disputed doc preserved & hidden, consent_logs retained with NULL user_id
    const td2 = await (
      await submitTakedown(
        new Request(origin + "/api/takedown", {
          method: "POST",
          headers: { origin, "Content-Type": "application/json" },
          body: JSON.stringify({
            track: "A",
            documentId: dupId,
            reason: "Emergency leak",
          }),
        }),
        {},
      )
    ).json();
    expect(td2.track).toBe("A");
    expect(
      (
        await deleteAccount(
          req("student", { documents: "delete" }, "DELETE"),
          {},
        )
      ).status,
    ).toBe(204);
    const [preserved] = await db.$client
      .query("select status, uploader_id from documents where id=$1", [dupId])
      .then((r) => r.rows);
    expect(preserved).toEqual({ status: "hidden", uploader_id: null });
    for (const documentId of rejectedTwice)
      expect(await readDocument(documentId)).toEqual({
        status: "removed",
        uploader_id: null,
        object_key: null,
        file_hash: null,
      });
    expect(await readDocument(current)).toMatchObject({
      status: "published",
      file_hash: sameHash,
    });
    expect(await readDocument(stuck)).toMatchObject({
      status: "removed",
      uploader_id: null,
      object_key: stuckKey,
    });
    vi.mocked(removeObject).mockImplementation(async () => {});
    await cleanupRemoved();
    expect((await readDocument(stuck)).object_key).toBeNull();
    // Lượt tải dở vẫn để lượt dọn hằng ngày xóa cả tệp tạm.
    expect(await readDocument(unfinished)).toMatchObject({
      status: "uploading",
      uploader_id: null,
    });
    // Người đăng đã chọn xóa hẳn thì xong tranh chấp là gỡ, không đăng lại.
    expect((await act(td2.id, "hide")).status).toBe(200);
    expect((await act(td2.id, "restore")).status).toBe(200);
    expect(await readDocument(dupId)).toMatchObject({
      status: "removed",
      object_key: null,
    });
    await db.$client.query("delete from rate_limits");
    await db.$client.query("delete from documents where id = any($1)", [
      [current, stuck, unfinished, ...rejectedTwice],
    ]);
    const retainedConsents = await db.$client.query(
      "select count(*)::int as c from consent_logs where user_id is null",
    );
    expect(retainedConsents.rows[0].c).toBeGreaterThan(0);

    // Yêu cầu gỡ chưa ai xét không khóa bài, nhưng tệp phải còn tới khi đóng hồ sơ.
    const claimed = crypto.randomUUID();
    await db.$client.query(
      "insert into documents(id,title,course_slug,type,uploader_id,size_bytes,extension,object_key,status,approved_at) values($1,'Bai bi bao','test','note','other',1,'md','documents/bai-bi-bao','published',now())",
      [claimed],
    );
    const claimCtx = { params: Promise.resolve({ id: claimed }) };
    const claim = async (reason: string) => {
      const response = await submitTakedown(
        req("", { track: "A", documentId: claimed, reason }),
        {},
      );
      expect(response.status).toBe(201);
      return (await response.json()).id as string;
    };
    const claimId = await claim("Yêu cầu một");
    expect(await claim("Yêu cầu một")).toBe(claimId);
    expect(await claim("Yêu cầu hai")).not.toBe(claimId);
    expect(
      (
        await review(
          req("admin", { status: "hidden", reason: "Kiểm tra" }, "PATCH"),
          claimCtx,
        )
      ).status,
    ).toBe(200);
    expect(
      (await remove(req("admin", undefined, "DELETE"), claimCtx)).status,
    ).toBe(204);
    expect(await keyOf(claimed)).toBe("documents/bai-bi-bao");
    const { rows: waiting } = await db.$client.query(
      "select id from takedown_requests where document_id=$1",
      [claimed],
    );
    expect(waiting).toHaveLength(2);
    for (const { id: caseId } of waiting) {
      const closed = await actTakedown(
        req("admin", { action: "dismiss" }, "PATCH"),
        { params: Promise.resolve({ id: caseId }) },
      );
      expect(closed.status).toBe(200);
      expect(await closed.json()).not.toHaveProperty("documentId");
    }
    expect(await keyOf(claimed)).toBeNull();

    // Bị khóa rồi xóa tài khoản và đăng ký lại bằng email cũ thì vẫn bị khóa.
    const signUp = async (email: string) => {
      const token = crypto.randomUUID();
      const id = crypto.randomUUID();
      await db
        .insert(user)
        .values({ id, name: "An", email, emailVerified: true });
      await db.insert(session).values({
        id: token,
        userId: id,
        token,
        expiresAt: new Date(Date.now() + 3600000),
      });
      cookies[id] =
        "better-auth.session_token=" +
        encodeURIComponent(token + "." + (await makeSignature(token, secret)));
      const result = await onboard(
        req(id, {
          school: "UET",
          nickname: `an.${id.slice(0, 8)}`,
          faculty: "Khoa Công nghệ thông tin",
          cohort: "K70",
          terms: true,
          privacy: true,
        }),
        {},
      );
      expect(result.status).toBe(200);
      return { id, lock: (await result.json()).lock };
    };
    const sanction = async (id: string, body: object) =>
      expect(
        (
          await applySanction(req("admin", body), {
            params: Promise.resolve({ id }),
          })
        ).status,
      ).toBe(201);
    const leave = async (id: string) =>
      expect(
        (await deleteAccount(req(id, { documents: "anonymize" }, "DELETE"), {}))
          .status,
      ).toBe(204);
    const retained = async () =>
      (await db.$client.query("select * from retained_locks")).rows;
    const first = await signUp("an@vnu.edu.vn");
    expect(first.lock).toBeNull();
    await leave(first.id);
    expect(await retained()).toEqual([]);

    const second = await signUp("an@vnu.edu.vn");
    await sanction(second.id, { level: "permanent", reason: "Mã độc" });
    await leave(second.id);
    const [kept] = await retained();
    expect(JSON.stringify(kept)).not.toContain("an@vnu");

    // Email khác không bị ảnh hưởng, xóa đi xóa lại vẫn không thoát.
    expect((await signUp("binh@vnu.edu.vn")).lock).toBeNull();
    const third = await signUp("An@VNU.edu.vn");
    expect(third.lock).toMatchObject({ level: "permanent", reason: "Mã độc" });
    expect(await retained()).toEqual([]);
    expect((await upload(req(third.id, {}), {})).status).toBe(403);
    await leave(third.id);
    const fourth = await signUp("an@vnu.edu.vn");
    expect(fourth.lock).toMatchObject({ level: "permanent" });

    // Được gỡ khóa thì lần sau đăng ký lại bình thường.
    await sanction(fourth.id, { level: "lifted", reason: "Khiếu nại đúng" });
    await leave(fourth.id);
    const fifth = await signUp("an@vnu.edu.vn");
    expect(fifth.lock).toBeNull();

    // Khóa tạm hết hạn thì không áp lại, và bị dọn hằng ngày.
    await sanction(fifth.id, {
      level: "temporary",
      reason: "Tái phạm",
      unlockAt: new Date(Date.now() + 86400000).toISOString(),
    });
    await leave(fifth.id);
    await pruneRetainedLocks();
    expect(await retained()).toHaveLength(1);
    await db.$client.query(
      `update retained_locks set lock=jsonb_set(lock,'{unlockAt}','"2026-01-01T00:00:00Z"')`,
    );
    expect((await signUp("an@vnu.edu.vn")).lock).toBeNull();
    await db.$client.query(
      `insert into retained_locks(email_hash,lock) values ('x','{"level":"temporary","reason":"x","unlockAt":"2026-01-01T00:00:00Z"}')`,
    );
    await pruneRetainedLocks();
    expect(await retained()).toEqual([]);

    // Góp ý cho web: phải đăng nhập, kèm được ảnh, chỉ quản trị viên đọc được.
    const writer = (await signUp("thu@vnu.edu.vn")).id;
    const call = (path: string, role: string, method = "GET", body?: object) =>
      new Request(origin + path, {
        method,
        headers: { origin, ...(role && { cookie: cookies[role] }) },
        body: body && JSON.stringify(body),
      });
    const letter = {
      kind: "bug",
      message: "Trang môn học không cuộn được trên điện thoại.",
      page: "/courses",
      images: [] as string[],
    };
    const send = (role: string, next: object = {}) =>
      sendFeedback(
        call("/api/feedback", role, "POST", { ...letter, ...next }),
        {},
      );
    const pickImage = async (filename = "loi.webp") =>
      beginFeedbackImage(
        call("/api/feedback/images", writer, "POST", {
          filename,
          sizeBytes: 100,
        }),
        {},
      );
    expect((await send("")).status).toBe(401);
    expect((await send(writer, { message: "ngắn" })).status).toBe(400);
    expect((await send(writer, { page: "https://la.example" })).status).toBe(
      400,
    );
    expect((await pickImage("a.svg")).status).toBe(400);
    const { ticket: shot } = await (await pickImage()).json();
    // Người khác không dùng được vé tải ảnh này.
    expect((await send("admin", { images: [shot] })).status).toBe(400);
    const sent = await send(writer, { images: [shot] });
    expect(sent.status).toBe(201);
    const { id: letterId } = await sent.json();
    const inbox = (role: string, query = "") =>
      adminFeedback(call("/api/admin/feedback" + query, role), {});
    expect((await inbox(writer)).status).toBe(403);
    const letters = (await (await inbox("admin")).json()) as AdminFeedback[];
    expect(letters).toMatchObject([
      {
        id: letterId,
        status: "new",
        page: "/courses",
        sender: { id: writer },
        images: [{ url: expect.stringContaining("/images/") }],
      },
    ]);
    expect(JSON.stringify(letters)).not.toMatch(/feedback\/[^"]+\.webp|@vnu/);
    const imageOf = (role: string) =>
      feedbackImage(call("/api/admin/feedback/x", role), {
        params: Promise.resolve({
          id: letterId,
          imageId: letters[0]!.images[0]!.id,
        }),
      }).then(({ status }) => status);
    expect(await imageOf(writer)).toBe(403);
    expect(await imageOf("admin")).toBe(307);
    const overview = async () => (await adminOverview(req("admin"), {})).json();
    expect(await overview()).toMatchObject({ newFeedback: 1 });
    const letterContext = { params: Promise.resolve({ id: letterId }) };
    const changed = await changeFeedback(
      call(`/api/admin/feedback/${letterId}`, "admin", "PATCH", {
        status: "done",
        note: "Đã sửa",
      }),
      letterContext,
    );
    expect(changed.status).toBe(200);
    expect(await overview()).toMatchObject({ newFeedback: 0 });
    expect(await (await inbox("admin", "?status=new")).json()).toEqual([]);
    expect(await (await inbox("admin", "?status=done")).json()).toMatchObject([
      { note: "Đã sửa", handlerNickname: expect.any(String) },
    ]);
    expect(await (await exportData(req(writer), {})).json()).toMatchObject({
      feedback: [{ kind: "bug", imageCount: 1 }],
    });

    // Người truy cập: đếm mỗi người một lần, khách đăng nhập rồi không tính đôi.
    const visit = async (role: string, id: string, agent = "Firefox") => {
      const headers = {
        origin,
        "User-Agent": agent,
        ...(role && { cookie: cookies[role] }),
      };
      return (
        await postVisit(
          new Request(origin + "/api/visit", {
            method: "POST",
            headers,
            body: JSON.stringify({ id }),
          }),
          {},
        )
      ).status;
    };
    const [firstBrowser, secondBrowser] = [
      crypto.randomUUID(),
      crypto.randomUUID(),
    ];
    const visits = async () =>
      (await (await adminStats(req("admin"), {})).json()).visits;
    expect(await visit("", "sai")).toBe(400);
    expect(await visit("", firstBrowser)).toBe(204);
    expect(await visit("", firstBrowser)).toBe(204);
    expect(await visit("", crypto.randomUUID(), "Googlebot/2.1")).toBe(204);
    expect(await visits()).toMatchObject([{ members: 0, guests: 1 }]);
    expect(await visit(writer, firstBrowser)).toBe(204);
    expect(await visit(writer, secondBrowser)).toBe(204);
    expect(await visits()).toMatchObject([{ members: 1, guests: 0 }]);
    await db.$client.query(
      "insert into daily_visitors values (current_date - 100, 'cu', false)",
    );
    await pruneVisits();
    expect(
      (await db.$client.query("select 1 from daily_visitors")).rows,
    ).toHaveLength(1);

    // Trang an ninh: có dữ liệu thật từ các bước trên, không lộ thứ riêng tư.
    await insertEvent({
      kind: "rate_limit",
      action: "GET /search",
      caller: "abcdef012345",
      count: 3,
    });
    await insertEvent({
      kind: "rate_limit",
      action: "GET /search",
      caller: "abcdef012345",
      count: 4,
    });
    const readSecurity = (role: string, query = "") =>
      securityReport(call("/api/admin/security" + query, role), {});
    expect((await readSecurity(writer)).status).toBe(403);
    expect((await readSecurity("admin", "?days=8")).status).toBe(400);
    const secured = await readSecurity("admin", "?days=7");
    expect(secured.status).toBe(200);
    const safety = (await secured.json()) as SecurityReport;
    expect(safety.callers).toContainEqual(
      expect.objectContaining({
        caller: "abcdef012345",
        count: 7,
        kinds: ["rate_limit"],
      }),
    );
    expect(safety.events.map(({ kind }) => kind)).toEqual(
      expect.arrayContaining(["admin_denied", "bad_input", "rate_limit"]),
    );
    expect(safety.accounts).toMatchObject({ admins: 1 });
    expect(safety.sessions.active).toBeGreaterThan(0);
    expect(safety.storage.feedback).toBe(100);
    expect(safety.admins).toMatchObject([{ nickname: expect.any(String) }]);
    expect(safety.adminActions).toContainEqual(
      expect.objectContaining({
        nickname: expect.any(String),
        action: "PATCH /admin/feedback/:id",
        detail: "done",
        target: letterId,
      }),
    );
    expect(JSON.stringify(safety)).not.toMatch(/@vnu|session_token/);
    for (const days of [30, 90])
      expect((await readSecurity("admin", `?days=${days}`)).status).toBe(200);

    vi.mocked(removeObject).mockClear();
    const removeLetter = () =>
      deleteFeedback(
        call(`/api/admin/feedback/${letterId}`, "admin", "DELETE"),
        letterContext,
      );
    // Ảnh chưa xóa được thì thư còn đó để xóa lại.
    vi.mocked(removeObject).mockRejectedValueOnce(new Error("R2"));
    expect((await removeLetter()).status).toBe(500);
    const removed = await removeLetter();
    expect(removed.status).toBe(204);
    expect(removeObject).toHaveBeenCalledWith(
      expect.stringMatching(/^feedback\/.+\.webp$/),
    );
    await db.$client.query(
      `update security_events set hour = now() - interval '91 days' where action='GET /search';
       update admin_actions set created_at = now() - interval '366 days' where detail='done'`,
    );
    await pruneSecurityLog();
    const { rows: kept90 } = await db.$client.query(
      "select 1 from security_events where action='GET /search' union all select 1 from admin_actions where detail='done'",
    );
    expect(kept90).toEqual([]);
  },
  30000,
);
