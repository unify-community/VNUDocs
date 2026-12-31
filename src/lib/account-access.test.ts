import { describe, expect, it } from "vitest";
import {
  getActionDetour,
  getPageRedirect,
  getAdminHref,
} from "./account-access";
import type { User } from "./types";

const guest = { status: "guest", setupStep: null } as const;
const active = { status: "active", setupStep: null } as const;
const locked = { status: "locked", setupStep: null } as const;
const newcomer = { status: "active", setupStep: "profile" } as const;
const withdrawn = { status: "active", setupStep: "terms" } as const;

describe("getPageRedirect", () => {
  it.each(["/upload", "/library", "/settings"])(
    "đưa khách từ %s sang trang đăng nhập kèm next",
    (page) => {
      expect(getPageRedirect(guest, page)).toBe(
        `/login?next=${encodeURIComponent(page)}`,
      );
    },
  );

  it.each(["/upload", "/library", "/settings"])(
    "đưa người chưa thiết lập từ %s sang onboarding",
    (page) => {
      expect(getPageRedirect(newcomer, page)).toBe(
        `/onboarding?next=${encodeURIComponent(page)}`,
      );
    },
  );

  it.each(["/upload", "/library?tab=saved", "/settings"])(
    "cho người đã thiết lập mở %s",
    (page) => {
      expect(getPageRedirect(active, page)).toBeUndefined();
    },
  );

  it("giữ môn học trong next", () => {
    expect(getPageRedirect(guest, "/upload?course=uet-cs1058")).toBe(
      `/login?next=${encodeURIComponent("/upload?course=uet-cs1058")}`,
    );
  });

  it("tài khoản bị khóa chỉ không mở được trang tải lên", () => {
    expect(getPageRedirect(locked, "/upload")).toBe("/account-locked");
    expect(getPageRedirect(locked, "/library")).toBeUndefined();
    expect(getPageRedirect(locked, "/library/disputes/a")).toBeUndefined();
    expect(getPageRedirect(locked, "/settings")).toBeUndefined();
  });

  it("đã rút đồng ý vẫn quản lý được dữ liệu của mình", () => {
    expect(getPageRedirect(withdrawn, "/upload")).toBe(
      "/onboarding?reason=terms&next=%2Fupload",
    );
    expect(getPageRedirect(withdrawn, "/library")).toBeUndefined();
    expect(getPageRedirect(withdrawn, "/settings")).toBeUndefined();
  });

  it("không nhầm trang có tên bắt đầu giống nhau", () => {
    expect(getPageRedirect(locked, "/library-x")).toBe("/account-locked");
  });
});

describe("getActionDetour", () => {
  it("chặn vote, lưu, yêu cầu và báo cáo sau khi rút đồng ý", () => {
    expect(getActionDetour(withdrawn, "/documents/a")).toBe(
      "/onboarding?reason=terms&next=%2Fdocuments%2Fa",
    );
  });

  it("đồng ý lại thì làm được ngay", () => {
    expect(getActionDetour(active, "/documents/a")).toBeUndefined();
  });
});

describe("getAdminHref", () => {
  const admin = { role: "admin" } as User;
  const active = { status: "active", setupStep: null, user: admin } as const;

  it("mở thẳng khu quản trị khi đã đồng ý điều khoản", () => {
    expect(getAdminHref(active)).toBe("/admin");
  });

  it("dẫn qua bước đồng ý rồi về khu quản trị khi điều khoản đổi", () => {
    expect(getAdminHref({ ...active, setupStep: "terms" })).toBe(
      "/onboarding?reason=terms&next=%2Fadmin",
    );
  });

  it("không hiện với sinh viên, khách và tài khoản bị khóa", () => {
    const student = { role: "student" } as User;
    expect(getAdminHref({ ...active, user: student })).toBeUndefined();
    expect(getAdminHref({ ...active, status: "locked" })).toBeUndefined();
    expect(
      getAdminHref({ ...active, status: "guest", user: null }),
    ).toBeUndefined();
  });
});
