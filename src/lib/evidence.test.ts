import { describe, expect, it } from "vitest";
import { getEvidenceError, parseEvidence, splitEvidence } from "./evidence";

const missing = "Thiếu chứng cứ.";

describe("ô chứng cứ", () => {
  it("mỗi dòng một mục, bỏ dòng trống", () =>
    expect(parseEvidence(" Công văn 12 \r\n\n  https://a.vn/x ")).toEqual([
      "Công văn 12",
      "https://a.vn/x",
    ]));

  it("báo khi trống, quá 20 mục hoặc quá dài", () => {
    expect(getEvidenceError(" \n ", missing)).toBe(missing);
    expect(getEvidenceError("a\n".repeat(20), missing)).toBeUndefined();
    expect(getEvidenceError("a\n".repeat(21), missing)).toContain("21");
    expect(getEvidenceError("a".repeat(1001), missing)).toContain("Mục 1");
    expect(getEvidenceError("a".repeat(501), missing, 500)).toContain("500");
  });
});

describe("splitEvidence", () => {
  it("tách liên kết http và https, giữ dấu câu ở ngoài", () =>
    expect(splitEvidence("Xem https://a.vn/x?y=1. Trang 2")).toEqual([
      "Xem ",
      { href: "https://a.vn/x?y=1", host: "a.vn" },
      ". Trang 2",
    ]));

  it("hiện tên miền thật, không theo chữ người gửi gõ", () =>
    expect(splitEvidence("https://vnu.edu.vn.xấu.example/a")).toEqual([
      {
        href: expect.stringContaining("xn--"),
        host: expect.stringMatching(/^vnu\.edu\.vn\.xn--.+\.example$/),
      },
    ]));

  it.each([
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "ftp://a.vn/x",
    "//a.vn/x",
    "https://vnu.edu.vn@xau.example/",
    "https://",
  ])("để nguyên %s thành chữ", (text) =>
    expect(splitEvidence(text)).toEqual([text]),
  );
});
