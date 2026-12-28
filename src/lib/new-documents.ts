import { byNewest } from "./document-filters";
import { toVietnamDate } from "./scoring";
import type { Document } from "./types";

type DatedDocument = Pick<
  Document,
  "id" | "status" | "approvedAt" | "uploadedAt"
>;

/** Trang tài liệu mới chỉ hiện chừng này tháng. */
export const RECENT_MONTHS = 3;
/** Mỗi tháng vừa một hàng thẻ trên màn hình rộng. */
export const COURSES_PER_MONTH = 4;

export interface DocumentMonth<T> {
  /** Dạng 2027-05, dùng làm khóa. */
  key: string;
  /** Dạng 5/2027, để hiện trên trang. */
  label: string;
  documents: T[];
}

/** Tài liệu published theo tháng duyệt, giờ Việt Nam, mới nhất đứng trước. */
export function groupByApprovedMonth<T extends DatedDocument>(
  documents: readonly T[],
): DocumentMonth<T>[] {
  const months = new Map<string, DocumentMonth<T>>();
  for (const document of documents.toSorted(byNewest)) {
    if (document.status !== "published" || document.approvedAt === null) {
      continue;
    }
    const { year, month } = toVietnamDate(document.approvedAt);
    const key = `${year}-${String(month).padStart(2, "0")}`;
    const group = months.get(key);
    if (group === undefined) {
      months.set(key, {
        key,
        label: `${month}/${year}`,
        documents: [document],
      });
    } else {
      group.documents.push(document);
    }
  }
  return [...months.values()];
}

/** Mỗi môn một tài liệu mới nhất, lấy các môn vừa có tài liệu mới gần đây nhất. */
export function getLatestPerCourse<T extends Pick<Document, "courseSlug">>(
  newestFirst: readonly T[],
  limit: number,
): T[] {
  const slugs = new Set<string>();
  return newestFirst
    .filter(({ courseSlug }) => {
      if (slugs.has(courseSlug)) return false;
      slugs.add(courseSlug);
      return true;
    })
    .slice(0, limit);
}
