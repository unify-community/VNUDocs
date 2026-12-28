import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getCourses, getDocuments } from "./data";
import { blockedPaths, listPublicPages } from "./public-pages";

const appPath = path.join(process.cwd(), "src", "app");
/** Mọi địa chỉ trang không có tham số, đọc từ thư mục app. */
const routes = readdirSync(appPath, { recursive: true, encoding: "utf8" })
  .map((file) => file.split(path.sep))
  .filter((parts) => parts.at(-1) === "page.tsx")
  .map((parts) => parts.slice(0, -1).filter((part) => !part.startsWith("(")))
  .filter((parts) => !parts.some((part) => part.startsWith("[")))
  .map((parts) => `/${parts.join("/")}`);
const isBlocked = (page: string) =>
  blockedPaths.some(
    (prefix) => page === prefix || page.startsWith(`${prefix}/`),
  );

describe("trang trong sitemap", () => {
  it("chỉ có trang công khai, không trùng", async () => {
    const paths = listPublicPages(await getCourses(), await getDocuments()).map(
      (page) => page.path,
    );
    expect(paths.filter(isBlocked)).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/");
  });

  it("bỏ tài liệu không công khai, giữ ngày duyệt", () => {
    const approvedAt = "2027-06-20T12:00:00+07:00";
    const pages = listPublicPages(
      [{ slug: "mon" }],
      [
        { id: "a", status: "published", approvedAt },
        { id: "b", status: "pending", approvedAt: null },
        { id: "c", status: "hidden", approvedAt },
        { id: "d", status: "removed", approvedAt },
      ],
    );
    expect(pages.slice(-2)).toEqual([
      { path: "/courses/mon", updatedAt: null },
      { path: "/documents/a", updatedAt: approvedAt },
    ]);
  });

  it("trang mới phải được xếp vào sitemap hoặc danh sách chặn", () => {
    const listed = listPublicPages([], []).map((page) => page.path);
    const unsorted = routes.filter(
      (route) => !listed.includes(route) && !isBlocked(route),
    );
    expect(unsorted.toSorted()).toEqual(["/login"]);
    expect(listed.filter((page) => !routes.includes(page))).toEqual([]);
  });
});
