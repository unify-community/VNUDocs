import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TERMS_VERSION } from "./legal";
import {
  legalPages,
  readLegalSource,
  readLegalText,
  type LegalPageId,
} from "./legal-documents";
import { listPlaceholders, parseFlow, parseLegalText } from "./legal-text";

const ids = Object.keys(legalPages) as LegalPageId[];

describe.each(ids)("văn bản %s", (id) => {
  const text = readLegalText(id);

  it("không đưa ghi chú nội bộ ra trang", () => {
    expect(JSON.stringify(text)).not.toMatch(/nội bộ - |NỘI BỘ|<!--|-->/);
    expect(text.body).not.toContain("CHECKLIST");
  });

  it("cùng phiên bản với bản người dùng đồng ý", () => {
    expect(text.version).toBe(TERMS_VERSION);
  });

  it("mỗi mục có một neo riêng", () => {
    const anchors = text.sections.map((section) => section.id);
    expect(anchors.length).toBeGreaterThan(2);
    expect(new Set(anchors).size).toBe(anchors.length);
  });
});

it("có migration khai phiên bản đang dùng", () => {
  const folder = "src/db/migrations";
  const sql = readdirSync(folder)
    .filter((name) => name.endsWith(".sql"))
    .map((name) => readFileSync(`${folder}/${name}`, "utf8"))
    .join("\n")
    .replace(/\s/g, "");
  for (const type of ["terms", "privacy", "upload_commitment"])
    expect(sql).toContain(`('${type}','${TERMS_VERSION}',`);
});

describe("parseLegalText", () => {
  const header =
    "**Ngày cập nhật:** `[A]` — **Ngày có hiệu lực:** `[B]` — **Phiên bản:** `v2`";

  it("bỏ comment ở mọi vị trí, kể cả khi thiếu dấu đóng", () => {
    const source = `<!-- NỘI BỘ -->\n# Tên\n\n${header}\n\n---\n\n## 1. Một\nChữ <!-- NỘI BỘ --> tiếp\n<!-- NỘI BỘ`;
    const text = parseLegalText(source);
    expect(text).toMatchObject({
      title: "Tên",
      version: "v2",
      updatedAt: "[A]",
      effectiveAt: "[B]",
      sections: [{ id: "muc-1", title: "1. Một", level: 2 }],
    });
    expect(text.body).not.toContain("NỘI BỘ");
  });

  it("báo lỗi khi thiếu phiên bản", () => {
    expect(() => parseLegalText("# Tên\n\n## 1. Một")).toThrow("Phiên bản");
  });
});

describe("listPlaceholders", () => {
  it("liệt kê chỗ chưa điền, không lấy trong ghi chú nội bộ", () => {
    expect(
      listPlaceholders("<!-- `[x]` [...] -->\n`[Họ tên]` [liên kết](/a) `90`"),
    ).toEqual(["[Họ tên]"]);
  });

  // Bản đã điền đủ thì cả hai vế cùng rỗng.
  it.each(ids)("không bỏ sót dấu ngoặc nào trong %s", (id) => {
    const { body, updatedAt, effectiveAt } = readLegalText(id);
    const brackets = [
      updatedAt,
      effectiveAt,
      ...(body.match(/\[[^\]]+\](?!\()/g) ?? []),
    ].filter((text) => text.startsWith("["));
    expect(listPlaceholders(readLegalSource(id))).toEqual(brackets);
  });
});

describe("parseFlow", () => {
  it("đọc sơ đồ trong chính sách gỡ bỏ", () => {
    const diagram = /```\n([\s\S]+?)```/.exec(readLegalText("takedown").body);
    expect(parseFlow(diagram?.[1] ?? "")).toEqual({
      steps: [
        "Nhận hồ sơ hợp lệ",
        "Tạm ẩn (≤ 72 giờ)",
        "Báo cả 2 bên + Gửi chứng cứ cho người đăng",
      ],
      branches: [
        [
          "Phản đối hợp lệ (≤ 10 ngày LV)",
          "Khôi phục (≤ 72 giờ) + Chuyển hồ sơ phản đối cho bên YC",
          "Giữ nguyên hiện trạng (chờ quyết định thụ lý của Tòa án / cơ quan có thẩm quyền)",
        ],
        ["Hết 10 ngày LV không phản đối", "Gỡ bỏ vĩnh viễn (removed)"],
      ],
    });
  });

  it("sơ đồ dạng khác thì trả về null", () => {
    expect(parseFlow("a -> b")).toBeNull();
  });
});
