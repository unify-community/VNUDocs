import { describe, expect, it } from "vitest";
import { listStudyTerms } from "./study-terms";

describe("listStudyTerms", () => {
  it("bắt đầu từ năm học đang diễn ra", () => {
    const terms = listStudyTerms("2027-06-20T12:00:00+07:00");
    expect(terms.slice(0, 3)).toEqual([
      "Kỳ 2, 2026-2027",
      "Kỳ 1, 2026-2027",
      "Kỳ 2, 2025-2026",
    ]);
    expect(terms).toHaveLength(10);
  });

  it("sang năm học mới từ 0 giờ ngày 1/9 theo giờ Việt Nam", () => {
    expect(listStudyTerms("2027-08-31T16:59:59Z")[0]).toBe("Kỳ 2, 2026-2027");
    expect(listStudyTerms("2027-08-31T17:00:00Z")[0]).toBe("Kỳ 2, 2027-2028");
  });
});
