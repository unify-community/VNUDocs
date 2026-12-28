import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import type { QuickSearchResponse } from "@/lib/quick-search";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({ rate: vi.fn() }));
vi.mock("@/lib/data", () => import("@/lib/data/sample"));
vi.mock("@/lib/server/rate-limit", () => ({ rate: mocks.rate }));

async function search(query: string): Promise<QuickSearchResponse> {
  const url = new URL("http://localhost/api/search");
  url.searchParams.set("q", query);
  return (await GET(new NextRequest(url), undefined)).json();
}

describe("GET /api/search", () => {
  it("chỉ trả các trường cần hiện và tối đa 5 kết quả mỗi nhóm", async () => {
    const { courses, documents } = await search("mẫu");
    expect(courses.length).toBeLessThanOrEqual(5);
    expect(documents).toHaveLength(5);
    for (const document of documents) {
      expect(Object.keys(document).toSorted()).toEqual([
        "courseCode",
        "id",
        "school",
        "title",
        "type",
      ]);
    }
  });

  it("tìm được môn theo tên không dấu", async () => {
    const { courses } = await search("co so du lieu");
    expect(courses.map(({ name }) => name)).toContain("Cơ sở dữ liệu");
  });

  it("từ khóa trống thì không trả gì", async () => {
    expect(await search("   ")).toEqual({ courses: [], documents: [] });
  });
});
