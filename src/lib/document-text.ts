/** Dài hơn mức này thì điện thoại xử lý chậm, chỉ hiện phần đầu. */
export const MAX_TEXT_LENGTH = 400_000;

export interface DocumentText {
  text: string;
  /** Tệp dài nên chỉ có phần đầu. */
  isCut: boolean;
}

/** null khi tệp không phải là chữ. */
export function decodeText(bytes: Uint8Array): DocumentText | null {
  const [first, second] = bytes;
  const isUtf16 =
    (first === 0xff && second === 0xfe) || (first === 0xfe && second === 0xff);
  const encoding = !isUtf16
    ? "utf-8"
    : first === 0xff
      ? "utf-16le"
      : "utf-16be";
  const text = new TextDecoder(encoding).decode(bytes).replace(/\r\n?/g, "\n");
  if (text.includes("\0")) return null;
  if (text.length <= MAX_TEXT_LENGTH) return { text, isCut: false };
  const head = text.slice(0, MAX_TEXT_LENGTH);
  const lastBreak = head.lastIndexOf("\n");
  return { text: lastBreak > 0 ? head.slice(0, lastBreak) : head, isCut: true };
}

const entities: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
};

export const escapeHtml = (text: string) =>
  text.replace(/[&<>]/g, (character) => entities[character] ?? character);

/**
 * Tách HTML của highlight.js thành từng dòng. Thẻ kéo dài qua nhiều dòng, như
 * chú thích khối, được đóng ở cuối dòng và mở lại ở dòng sau.
 */
export function splitHighlightedLines(html: string): string[] {
  const open: string[] = [];
  return html.split("\n").map((line) => {
    const start = open.join("");
    for (const [tag] of line.matchAll(/<span[^>]*>|<\/span>/g)) {
      if (tag === "</span>") open.pop();
      else open.push(tag);
    }
    return start + line + "</span>".repeat(open.length);
  });
}
