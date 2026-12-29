import { describe, expect, it } from "vitest";
import { getFaculties } from "@/lib/faculties";
import { schools } from "@/lib/labels";
import { getStoredFormat } from "@/lib/upload-files";
import { uploadSchema } from "./document/document.schema";
import { reportSchema } from "./report/report.schema";
import { onboardingSchema, profilePatchSchema } from "./user/user.schema";

const profile = {
  school: "UET",
  nickname: "tho_code",
  faculty: "Khoa Công nghệ thông tin",
  cohort: "K70",
  terms: true,
  privacy: true,
};
const upload = {
  title: "Ôn tập",
  courseSlug: "uet-mat1093",
  type: "note",
  sizeBytes: 10,
  copyright: true,
};
const accepts = (
  schema: { safeParse: (value: unknown) => { success: boolean } },
  value: unknown,
) => schema.safeParse(value).success;

describe("đầu vào của máy chủ khớp với biểu mẫu", () => {
  it("VNU là nguồn tài liệu chung, không phải trường của người dùng", () => {
    expect(accepts(onboardingSchema, { ...profile, school: "VNU" })).toBe(
      false,
    );
  });

  it.each(schools.filter((s) => s !== "VNU"))(
    "hồ sơ nhận trường %s",
    (school) => {
      const faculty = getFaculties(school)?.[0] ?? "Khoa tự ghi";
      expect(accepts(onboardingSchema, { ...profile, school, faculty })).toBe(
        true,
      );
    },
  );

  it("hồ sơ chặn khoa của trường khác", () => {
    expect(accepts(onboardingSchema, { ...profile, school: "HUS" })).toBe(
      false,
    );
  });

  it("hồ sơ chặn trường lạ và nickname sai quy tắc", () => {
    expect(accepts(onboardingSchema, { ...profile, school: "ABC" })).toBe(
      false,
    );
    for (const nickname of ["ab", "có khoảng trắng", "a".repeat(25)]) {
      expect(accepts(onboardingSchema, { ...profile, nickname })).toBe(false);
    }
    expect(
      onboardingSchema.parse({ ...profile, nickname: " thỏ ".normalize("NFD") })
        .nickname,
    ).toBe("thỏ");
  });

  it("sửa hồ sơ nhận từng trường, không nhận trường lạ hay thân rỗng", () => {
    for (const [key, value] of Object.entries(profile)) {
      const isConsent = key === "terms" || key === "privacy";
      expect(accepts(profilePatchSchema, { [key]: value })).toBe(!isConsent);
    }
    expect(accepts(profilePatchSchema, { showOnLeaderboard: false })).toBe(
      true,
    );
    expect(accepts(profilePatchSchema, {})).toBe(false);
    expect(accepts(profilePatchSchema, { role: "admin" })).toBe(false);
  });

  it("nhận mọi đuôi tệp mà ô chọn tệp cho phép, trừ ảnh", () => {
    for (const filename of ["a.pdf", "a.markdown", "a.ipynb", "A.SQL"]) {
      expect(accepts(uploadSchema, { ...upload, filename })).toBe(true);
    }
    for (const filename of ["a.png", "a.exe", ".md", "md"]) {
      expect(accepts(uploadSchema, { ...upload, filename })).toBe(false);
    }
    expect(getStoredFormat("a.markdown")).toBe("markdown");
    expect(getStoredFormat("a.go")).toBe("code");
  });

  it("báo cáo chỉ bắt buộc mô tả với lý do khác", () => {
    expect(accepts(reportSchema, { reason: "malware" })).toBe(true);
    expect(accepts(reportSchema, { reason: "other", details: " " })).toBe(
      false,
    );
    expect(
      accepts(reportSchema, { reason: "malware", details: "a".repeat(501) }),
    ).toBe(false);
  });
});
