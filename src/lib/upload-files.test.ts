import { describe, expect, it } from "vitest";
import {
  checkFiles,
  getEvidenceError,
  getFileKind,
  MAX_FILE_BYTES,
  MAX_IMAGES,
  moveItem,
  needsEvidence,
  type FileFacts,
} from "./upload-files";

const jpgHead = Uint8Array.of(0xff, 0xd8, 0xff, 0xe1, 0, 0);
const pngHead = Uint8Array.of(
  0x89,
  0x50,
  0x4e,
  0x47,
  0x0d,
  0x0a,
  0x1a,
  0x0a,
  0,
);
const text = (value: string) => new TextEncoder().encode(value);
const file = (name: string, head: Uint8Array, size = 1000): FileFacts => ({
  name,
  head,
  size,
});
const jpg = file("trang-1.JPG", jpgHead);
const png = file("trang-2.png", pngHead);
const pdf = file("de-thi.pdf", text("%PDF-1.7\n"));

describe("getFileKind", () => {
  it.each([
    [jpg, "image"],
    [file("a.jpeg", jpgHead), "image"],
    [png, "image"],
    [pdf, "pdf"],
    [file("a.pdf", text("\n\n%PDF-1.4")), "pdf"],
    [file("ghi-chu.md", text("# Chương 1")), "markdown"],
    [file("main.cpp", text("int main() {}")), "code"],
  ])("nhận ra %o", (facts, kind) => {
    expect(getFileKind(facts)).toBe(kind);
  });

  it.each([
    ["đuôi pdf nhưng nội dung là ảnh", file("a.pdf", jpgHead)],
    ["đuôi jpg nhưng nội dung là png", file("a.jpg", pngHead)],
    ["đuôi png nhưng nội dung là chữ", file("a.png", text("xin chào"))],
    ["đuôi code nhưng nội dung nhị phân", file("a.c", pngHead)],
    ["đuôi md nhưng nội dung là pdf", file("a.md", text("%PDF-1.7"))],
    ["đuôi lạ", file("a.exe", text("MZ"))],
    ["không có đuôi", file("Makefile", text("all:"))],
  ])("từ chối %s", (_, facts) => {
    expect(getFileKind(facts)).toBeNull();
  });
});

describe("checkFiles", () => {
  it("nhận nhiều ảnh, hoặc đúng một tệp khác", () => {
    expect(checkFiles([jpg, png], null)).toEqual({ kind: "image" });
    expect(checkFiles([pdf], null)).toEqual({ kind: "pdf" });
  });

  it("cho đổi một tệp khác lấy tệp mới", () => {
    expect(checkFiles([pdf], { kind: "markdown", count: 1 })).toEqual({
      kind: "pdf",
    });
  });

  it("báo lỗi khi trộn ảnh với tệp khác", () => {
    expect(checkFiles([jpg, pdf], null).error).toContain("Không gộp ảnh");
    expect(checkFiles([pdf], { kind: "image", count: 2 }).error).toContain(
      "Không gộp ảnh",
    );
    expect(checkFiles([jpg], { kind: "pdf", count: 1 }).error).toContain(
      "Không gộp ảnh",
    );
  });

  it("báo lỗi khi chọn hai tệp không phải ảnh", () => {
    expect(checkFiles([pdf, pdf], null).error).toContain("một tệp");
  });

  it("nhận đúng mức dung lượng tối đa, quá một byte thì báo lỗi", () => {
    expect(checkFiles([{ ...pdf, size: MAX_FILE_BYTES }], null).error).toBe(
      undefined,
    );
    expect(
      checkFiles([{ ...pdf, size: MAX_FILE_BYTES + 1 }], null).error,
    ).toContain("25 MB");
  });

  it("báo lỗi với tệp trống", () => {
    expect(checkFiles([{ ...pdf, size: 0 }], null).error).toContain(
      "không có nội dung",
    );
  });

  it("tính cả số ảnh đã chọn vào mức tối đa", () => {
    const full = { kind: "image", count: MAX_IMAGES - 1 } as const;
    expect(checkFiles([jpg], full)).toEqual({ kind: "image" });
    expect(checkFiles([jpg, png], full).error).toContain("40 ảnh");
  });

  it("nói rõ đuôi lạ khác với nội dung không khớp", () => {
    expect(checkFiles([file("a.exe", text("MZ"))], null).error).toContain(
      "Không nhận",
    );
    expect(checkFiles([file("a.pdf", jpgHead)], null).error).toContain(
      "không khớp",
    );
  });
});

describe("bằng chứng", () => {
  it("chỉ bắt buộc với slide và đề thi", () => {
    expect((["exam", "slide"] as const).every(needsEvidence)).toBe(true);
    expect(([null, "lab", "note"] as const).some(needsEvidence)).toBe(false);
  });

  it("nhận ảnh và PDF, không nhận tệp chữ", () => {
    expect(getEvidenceError(jpg)).toBeUndefined();
    expect(getEvidenceError(pdf)).toBeUndefined();
    expect(getEvidenceError(file("a.md", text("cho phép")))).toBeDefined();
  });
});

describe("moveItem", () => {
  it("chuyển mục tới chỗ mới và giữ thứ tự phần còn lại", () => {
    expect(moveItem(["a", "b", "c"], 0, 2)).toEqual(["b", "c", "a"]);
    expect(moveItem(["a", "b", "c"], 2, 0)).toEqual(["c", "a", "b"]);
  });

  it("giữ nguyên khi vị trí nằm ngoài", () => {
    const items = ["a", "b"];
    expect(moveItem(items, 0, -1)).toBe(items);
    expect(moveItem(items, 1, 2)).toBe(items);
  });
});
