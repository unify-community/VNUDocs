import { describe, expect, it } from "vitest";
import {
  decodeText,
  escapeHtml,
  MAX_TEXT_LENGTH,
  splitHighlightedLines,
} from "./document-text";

const toBytes = (text: string) => new TextEncoder().encode(text);

describe("decodeText", () => {
  it("đọc được chữ tiếng Việt", () => {
    expect(decodeText(toBytes("Đề thi"))).toMatchObject({
      text: "Đề thi",
      isCut: false,
    });
  });

  it("không nhận tệp nhị phân", () => {
    expect(decodeText(new Uint8Array([0, 1, 2, 0, 255]))).toBeNull();
  });

  it("cắt tệp quá dài và báo lại", () => {
    const result = decodeText(toBytes("dòng\n".repeat(MAX_TEXT_LENGTH / 4)));
    expect(result?.isCut).toBe(true);
    expect(result?.text.length).toBeLessThanOrEqual(MAX_TEXT_LENGTH);
  });
});

describe("splitHighlightedLines", () => {
  it("đóng và mở lại thẻ màu khi thẻ kéo qua nhiều dòng", () => {
    expect(
      splitHighlightedLines('<span class="hljs-comment">/* a\nb */</span> c'),
    ).toEqual([
      '<span class="hljs-comment">/* a</span>',
      '<span class="hljs-comment">b */</span> c',
    ]);
  });
});

describe("escapeHtml", () => {
  it("không để HTML trong tệp chạy được", () => {
    expect(escapeHtml('<img src="x">')).not.toContain("<");
  });
});
