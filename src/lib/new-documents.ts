import { byNewest } from "./document-filters";
import { toVietnamDate } from "./scoring";
import type { Document } from "./types";

type DatedDocument = Pick<
  Document,
  "id" | "status" | "approvedAt" | "uploadedAt"
>;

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

/** Chia thành từng dây. Dây cuối có thể thiếu tờ. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  );
}

const ROPE_SAG_REM = 4.375;
const CLIP_OVERLAP_REM = 0.5625;

/**
 * Tờ giấy thứ `index` phải hạ xuống bao nhiêu rem để kẹp chạm dây. `count` là số
 * tờ trên dây đó, `size` là số tờ khi dây đầy; dây thiếu tờ thì dồn vào giữa.
 */
export function getSheetDrop(
  index: number,
  count: number,
  size: number,
): number {
  const position = 0.5 + (index + 0.5 - count / 2) / size;
  const sag = 2 * position * (1 - position) * ROPE_SAG_REM;
  return Math.round((sag - CLIP_OVERLAP_REM) * 1000) / 1000;
}

const tilts = [-2.2, 1.6, -1.2, 2.4];

/** Độ nghiêng theo độ, cố định theo vị trí để server và client vẽ giống nhau. */
export const getSheetTilt = (monthIndex: number, index: number) =>
  tilts[(monthIndex + index) % tilts.length] ?? 0;
