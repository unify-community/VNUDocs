import { describe, expect, it, vi } from "vitest";
import { GET as browse } from "./browse/route";
import { GET as options } from "./options/route";
import { courses } from "@/lib/data/courses";
import { coursePage } from "@/lib/course-page";
import { schoolCourses } from "@/lib/data/school-courses";

vi.mock("@/lib/data", () => import("@/lib/data/sample"));
const req = (query: string) =>
  new Request("http://localhost/api/courses/" + query);

describe("danh mục công khai", () => {
  it("chia trang riêng từng nhóm, giữ tổng và thứ tự", () => {
    const counts = Object.fromEntries(
      courses.slice(0, 26).map((c, i) => [c.slug, i + 1]),
    );
    const first = coursePage(courses, counts, {});
    expect(first.totalDocumented).toBe(26);
    expect(
      coursePage(courses, { ...counts, [courses[0].slug]: 80 }, {})
        .documented[0].documentCount,
    ).toBe(80);
    expect(first.documented).toHaveLength(6);
    expect(first.pending).toHaveLength(6);
    expect(first.documented[0].documentCount).toBe(26);
    const next = coursePage(courses, counts, {}, "pending", 6);
    expect(next.documented).toEqual([]);
    expect(next.pending).toHaveLength(24);
    expect(
      new Set([...first.pending, ...next.pending].map((c) => c.slug)).size,
    ).toBe(30);
    expect(coursePage(courses, counts, {}, "pending", 30).pending).toHaveLength(
      4,
    );
  });
  it("lọc theo trường trước khi gộp môn chung", () => {
    const all = [...courses, ...schoolCourses];
    expect(
      coursePage(all, {}, { query: "PHI1006" }).pending.map((c) => c.slug),
    ).toEqual(["vnu-phi1006"]);
    expect(
      coursePage(all, {}, { query: "PHI1006", school: "HUS" }).pending.map(
        (c) => c.slug,
      ),
    ).toEqual(["hus-phi1006"]);
  });
  it("giới hạn dữ liệu trang và từ chối offset sai", async () => {
    const res = await browse(req("browse"), {});
    expect(res.headers.get("Vercel-CDN-Cache-Control")).toContain("s-maxage");
    const body = await res.json();
    expect(body.documented.length + body.pending.length).toBeLessThanOrEqual(
      12,
    );
    expect((await browse(req("browse?offset=-1"), {})).status).toBe(400);
  });
  it("ô tải lên chỉ lấy thông tin cần hiển thị và giữ đúng slug của trường", async () => {
    const get = async (q: string) =>
      (await options(req("options?" + q), {})).json();
    expect(await get("q=")).toEqual([]);
    expect(await get("slug=missing")).toEqual([]);
    const rows = await get("q=PHI1006");
    expect(rows.length).toBeGreaterThan(1);
    expect(rows.length).toBeLessThanOrEqual(30);
    const selected = await get("slug=hus-phi1006");
    expect(selected).toEqual([
      rows.find((r: { slug: string }) => r.slug === "hus-phi1006"),
    ]);
    expect(Object.keys(selected[0]).sort()).toEqual([
      "code",
      "name",
      "school",
      "slug",
    ]);
  });
});
