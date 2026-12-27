/** Phần cần dùng của một mẩu chữ do PDF.js trả về. */
export interface PdfTextItem {
  str: string;
  hasEOL: boolean;
  height: number;
  /** Phần tử cuối là vị trí dọc, tính từ đáy trang. */
  transform: readonly number[];
}

/** Khoảng cách giữa hai dòng lớn hơn mức này thì coi là đoạn mới. */
const PARAGRAPH_GAP = 2;

/** Ghép chữ của một trang PDF thành từng đoạn cho trình đọc màn hình. */
export function toParagraphs(items: readonly PdfTextItem[]): string[] {
  const paragraphs: string[] = [];
  let current = "";
  let lastTop: number | null = null;
  let lastHeight = 0;
  for (const { str, hasEOL, height, transform } of items) {
    const top = transform.at(-1) ?? 0;
    if (str.trim() !== "") {
      const isNew =
        lastTop !== null &&
        Math.abs(lastTop - top) > PARAGRAPH_GAP * Math.max(lastHeight, height);
      if (isNew) {
        paragraphs.push(current);
        current = "";
      }
      lastTop = top;
      lastHeight = height;
    }
    current += str + (hasEOL ? " " : "");
  }
  return [...paragraphs, current]
    .map((text) => text.replace(/\s+/g, " ").trim())
    .filter((text) => text !== "");
}
