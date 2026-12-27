import { describe, expect, it } from "vitest";
import { getReportErrors, REPORT_DETAILS_MAX } from "./report";

describe("getReportErrors", () => {
  it("bắt buộc chọn lý do", () => {
    expect(getReportErrors({ reason: null, details: "" })).toEqual({
      reason: expect.any(String),
    });
  });

  it("chỉ bắt buộc mô tả với lý do khác", () => {
    expect(getReportErrors({ reason: "copyright", details: "" })).toEqual({});
    expect(getReportErrors({ reason: "other", details: "  " })).toEqual({
      details: expect.any(String),
    });
    expect(getReportErrors({ reason: "other", details: "Trang 3" })).toEqual(
      {},
    );
  });

  it("giới hạn độ dài mô tả", () => {
    const details = "ế".repeat(REPORT_DETAILS_MAX);
    expect(getReportErrors({ reason: "malware", details })).toEqual({});
    expect(
      getReportErrors({ reason: "malware", details: `${details}a` }),
    ).toEqual({ details: expect.any(String) });
  });
});
