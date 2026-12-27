import { describe, expect, it } from "vitest";
import {
  emptyIdentity,
  getCounterErrors,
  getIdentityErrors,
  getTakedownErrors,
  parseDocumentLink,
  toRequesterType,
  type TakedownDraft,
} from "./takedown-form";

const host = "vnudocs.example";
const identity = {
  name: "Bên thử",
  email: "thu@example.com",
  phone: "0000 000 000",
  idNumber: "000000000000",
  address: "Địa chỉ thử",
};
const draft: TakedownDraft = {
  ...identity,
  track: "B",
  link: "https://vnudocs.example/documents/a",
  description: "Trang 2 chép từ sách.",
  role: "owner",
  isCommitted: true,
};
const context = {
  host,
  documentExists: (id: string) => id === "a",
  hasEvidence: true,
  hasAuthorization: false,
};

describe("parseDocumentLink", () => {
  it.each([
    "https://vnudocs.example/documents/a",
    "http://VNUDocs.example/documents/a/?x=1#trang-2",
    "vnudocs.example/documents/a",
    " /documents/a ",
  ])("nhận %s", (link) => expect(parseDocumentLink(link, host)).toBe("a"));

  it.each([
    "",
    "a",
    "https://khac.example/documents/a",
    "https://vnudocs.example.khac.example/documents/a",
    "https://vnudocs.example/courses/a",
    "https://vnudocs.example/documents/a/b",
    "https://vnudocs.example/documents/%E0%A4%A",
    "javascript:alert(1)",
    "//khac.example/documents/a",
  ])("không nhận %s", (link) =>
    expect(parseDocumentLink(link, host)).toBeNull(),
  );
});

describe("getTakedownErrors", () => {
  const fieldsOf = (
    change: Partial<TakedownDraft>,
    contextChange: Partial<typeof context> = {},
  ) =>
    Object.keys(
      getTakedownErrors(
        { ...draft, ...change },
        { ...context, ...contextChange },
      ),
    );

  it("hồ sơ bản quyền đủ thì không có lỗi", () => {
    expect(fieldsOf({})).toEqual([]);
  });

  it("chưa điền gì", () => {
    expect(fieldsOf({ track: null, link: "", description: " " })).toEqual([
      "track",
      "link",
      "description",
    ]);
  });

  it("khẩn cấp chỉ cần đường dẫn và mô tả", () => {
    expect(
      fieldsOf(
        { ...emptyIdentity, track: "A", role: null, isCommitted: false },
        { hasEvidence: false },
      ),
    ).toEqual([]);
  });

  it("bản quyền thiếu hồ sơ", () => {
    expect(
      fieldsOf(
        { ...emptyIdentity, role: null, isCommitted: false },
        { hasEvidence: false },
      ),
    ).toEqual([
      "role",
      "name",
      "email",
      "phone",
      "idNumber",
      "address",
      "evidence",
      "isCommitted",
    ]);
  });

  it("chỉ người được ủy quyền phải kèm giấy ủy quyền", () => {
    expect(fieldsOf({ role: "representative" })).toEqual(["authorization"]);
    expect(
      fieldsOf({ role: "representative" }, { hasAuthorization: true }),
    ).toEqual([]);
    expect(fieldsOf({ role: "authority" })).toEqual([]);
  });

  it("phân biệt đường dẫn lạ và tài liệu không tồn tại", () => {
    const get = (link: string) =>
      getTakedownErrors({ ...draft, link }, context).link;
    expect(get("https://khac.example/documents/a")).toContain("VNUDocs");
    expect(get("/documents/b")).toContain("Không có tài liệu");
  });
});

it("số điện thoại và số giấy tờ sai dạng", () => {
  expect(
    Object.keys(getIdentityErrors({ ...identity, phone: "12", idNumber: "1" })),
  ).toEqual(["phone", "idNumber"]);
});

it("phản đối cần đủ hồ sơ", () => {
  const counter = { ...identity, statement: "Đã xin phép.", isCommitted: true };
  expect(getCounterErrors(counter, { hasEvidence: true })).toEqual({});
  expect(
    Object.keys(
      getCounterErrors(
        { ...counter, statement: "", isCommitted: false },
        { hasEvidence: false },
      ),
    ),
  ).toEqual(["statement", "evidence", "isCommitted"]);
});

it("vai người gửi thành loại bên yêu cầu", () => {
  expect(toRequesterType("owner")).toBe("rights_holder");
  expect(toRequesterType("representative")).toBe("rights_holder");
  expect(toRequesterType("authority")).toBe("authority");
  expect(toRequesterType(null)).toBe("other");
});
