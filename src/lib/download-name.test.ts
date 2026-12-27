import { describe, expect, it } from "vitest";
import { getDownloadName, getExtension } from "./download-name";

describe("getDownloadName", () => {
  it("lấy tên tài liệu, bỏ nhãn [Mẫu] ở đầu và giữ đuôi của tệp", () => {
    expect(getDownloadName("[Mẫu] Tóm tắt cây nhị phân", "a.pdf")).toBe(
      "Tóm tắt cây nhị phân.pdf",
    );
    expect(getDownloadName("Ghi chú", "bai.MD")).toBe("Ghi chú.md");
  });

  it("bỏ ký tự hệ điều hành cấm và khoảng trắng thừa", () => {
    expect(getDownloadName('Đề 1/2: "A" <B>|C?*\\D', "a.pdf")).toBe(
      "Đề 1 2 A B C D.pdf",
    );
  });

  it("không cho tên thoát ra thư mục khác hay thành tệp ẩn", () => {
    expect(getDownloadName("../../bí mật", "a.pdf")).toBe("bí mật.pdf");
    expect(getDownloadName(".env", "a.md")).toBe("env.md");
  });

  it("bỏ ký tự đảo chiều chữ và ký tự điều khiển", () => {
    expect(getDownloadName("Đề\u202Efdp\u0000 thi", "a.cpp")).toBe(
      "Đề fdp thi.cpp",
    );
  });

  it("có tên thay thế khi không còn chữ nào", () => {
    expect(getDownloadName("???", "a.pdf")).toBe("Tài liệu.pdf");
  });

  it("tránh tên thiết bị của Windows", () => {
    expect(getDownloadName("CON", "a.pdf")).toBe("CON tài liệu.pdf");
  });

  it("cắt tên dài theo byte mà không cắt giữa chữ có dấu", () => {
    const name = getDownloadName("ệ".repeat(300), "a.pdf");
    expect(new TextEncoder().encode(name).length).toBeLessThanOrEqual(204);
    expect(name).toMatch(/^ệ+\.pdf$/);
  });
});

describe("getExtension", () => {
  it("trả về chuỗi rỗng khi không có đuôi", () => {
    expect(getExtension("Makefile")).toBe("");
    expect(getExtension("a.tar.GZ")).toBe(".gz");
  });
});
