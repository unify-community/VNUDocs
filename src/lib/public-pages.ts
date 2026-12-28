import { toCoursePath, toDocumentPath } from "./site";
import type { Course, Document, IsoDateTime } from "./types";

/** Khu vực riêng tư hoặc nội bộ, máy tìm kiếm không được vào. */
export const blockedPaths = [
  "/admin",
  "/library",
  "/settings",
  "/upload",
  "/onboarding",
  "/account-locked",
  "/dev",
  "/api",
] as const;

/**
 * Trang có địa chỉ cố định đưa vào sitemap. Không có /login vì không có nội
 * dung.
 */
const fixedPaths = [
  "/",
  "/courses",
  "/search",
  "/new-documents",
  "/leaderboard",
  "/terms",
  "/privacy",
  "/guidelines",
  "/takedown-policy",
  "/takedown",
] as const;

export interface PublicPage {
  path: string;
  /** Lúc tài liệu được duyệt, null khi không biết. */
  updatedAt: IsoDateTime | null;
}

/** Mọi trang đưa vào sitemap. Chỉ tài liệu đang công khai được liệt kê. */
export function listPublicPages(
  courses: readonly Pick<Course, "slug">[],
  documents: readonly Pick<Document, "id" | "status" | "approvedAt">[],
): PublicPage[] {
  return [
    ...fixedPaths.map((path) => ({ path, updatedAt: null })),
    ...courses.map(({ slug }) => ({
      path: toCoursePath(slug),
      updatedAt: null,
    })),
    ...documents
      .filter(({ status }) => status === "published")
      .map(({ id, approvedAt }) => ({
        path: toDocumentPath(id),
        updatedAt: approvedAt,
      })),
  ];
}
