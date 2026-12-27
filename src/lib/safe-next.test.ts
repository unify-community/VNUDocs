import { describe, expect, it } from "vitest";
import { getSafeNext, withNext } from "./safe-next";

describe("getSafeNext", () => {
  it.each([
    "/",
    "/courses",
    "/courses/uet-cs1058?type=exam",
    "/search?q=gi%E1%BA%A3i%20t%C3%ADch#ket-qua",
    "/search?q=https://evil.com",
  ])("giữ đường dẫn nội bộ %s", (value) => {
    expect(getSafeNext(value)).toBe(value);
  });

  it.each([
    "//evil.com",
    "https://evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "\t//evil.com",
    "/..//evil.com",
    "/.//evil.com",
    "javascript:alert(1)",
    "evil.com",
    " /courses",
    "",
    null,
    undefined,
    ["/courses", "/search"],
  ])("đưa %j về trang chủ", (value) => {
    expect(getSafeNext(value)).toBe("/");
  });

  it.each(["/login", "/login?next=/courses", "/onboarding", "/account-locked"])(
    "không quay lại trang trung gian %s",
    (value) => {
      expect(getSafeNext(value)).toBe("/");
    },
  );
});

describe("withNext", () => {
  it("mã hóa đích để không lẫn với tham số khác", () => {
    expect(withNext("/login", "/search?q=a&type=exam")).toBe(
      "/login?next=%2Fsearch%3Fq%3Da%26type%3Dexam",
    );
  });

  it("nối thêm vào tham số sẵn có", () => {
    expect(withNext("/onboarding?reason=terms", "/courses")).toBe(
      "/onboarding?reason=terms&next=%2Fcourses",
    );
  });

  it("không ghi next khi đích là trang chủ hoặc không an toàn", () => {
    expect(withNext("/login", "/")).toBe("/login");
    expect(withNext("/login", "//evil.com")).toBe("/login");
  });
});
