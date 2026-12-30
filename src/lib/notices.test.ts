import { describe, expect, it } from "vitest";
import {
  compareAnnouncements,
  diffTopRanks,
  getAnnouncementState,
  isNoticeLink,
  parseNoticeBody,
} from "./notices";

describe("trạng thái thông báo", () => {
  const now = "2027-06-20T00:00:00.000Z";
  const state = (publishedAt: string | null, expiresAt: string | null = null) =>
    getAnnouncementState({ publishedAt, expiresAt }, now);

  it("tính theo giờ đăng và giờ hết hạn", () => {
    expect(state(null)).toBe("draft");
    expect(state("2027-06-21T00:00:00.000Z")).toBe("scheduled");
    expect(state(now)).toBe("live");
    expect(state("2027-06-01T00:00:00.000Z", now)).toBe("expired");
  });

  it("ghim đứng trước bản mới hơn", () => {
    const pinned = { isPinned: true, publishedAt: "2027-01-01T00:00:00Z" };
    const fresh = { isPinned: false, publishedAt: "2027-06-01T00:00:00Z" };
    expect([fresh, pinned].toSorted(compareAnnouncements)).toEqual([
      pinned,
      fresh,
    ]);
  });
});

describe("liên kết trong thông báo", () => {
  it.each(["/courses", "/courses?q=a", "https://vnu.edu.vn/tin"])(
    "nhận %s",
    (url) => expect(isNoticeLink(url)).toBe(true),
  );
  it.each([
    "",
    "//evil.example",
    "/\\evil.example",
    "http://vnu.edu.vn",
    "javascript:alert(1)",
    "https://a@evil.example",
    "https://",
    "/a b",
  ])("không nhận %s", (url) => expect(isNoticeLink(url)).toBe(false));
});

describe("nội dung thông báo", () => {
  it("tách tiêu đề nhỏ, danh sách và đoạn văn", () => {
    expect(
      parseNoticeBody(
        "Chào bạn.\nDòng hai.\n\n## Có gì mới\n- Một\n- Hai\nHết.",
      ),
    ).toEqual([
      { kind: "paragraph", text: "Chào bạn.\nDòng hai." },
      { kind: "heading", text: "Có gì mới" },
      { kind: "list", items: ["Một", "Hai"] },
      { kind: "paragraph", text: "Hết." },
    ]);
  });
  it("giữ nguyên HTML dưới dạng chữ", () => {
    expect(parseNoticeBody("<b>a</b>")).toEqual([
      { kind: "paragraph", text: "<b>a</b>" },
    ]);
  });
});

it("so nhóm đầu bảng giữa hai lần kiểm tra", () => {
  const current = [
    { userId: "an", rank: 1 },
    { userId: "chi", rank: 2 },
  ];
  expect(diffTopRanks(["an", "binh"], current)).toEqual({
    entered: [{ userId: "chi", rank: 2 }],
    left: ["binh"],
  });
  expect(diffTopRanks(["an", "chi"], current)).toEqual({
    entered: [],
    left: [],
  });
});
