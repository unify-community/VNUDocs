import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { schoolLogos } from "@/components/school-badge";
import { schoolLabels, schoolNames, schools } from "./labels";

describe("danh sách trường", () => {
  it("đủ 14 lựa chọn, không trùng, OTHER đứng cuối", () => {
    expect(schools).toHaveLength(14);
    expect(new Set(schools).size).toBe(schools.length);
    expect(schools.at(-1)).toBe("OTHER");
    expect(schools.toSorted()).toEqual(Object.keys(schoolLabels).toSorted());
  });

  it.each(schools)("%s có nhãn, tên, logo và file logo", (school) => {
    expect(schoolLabels[school].trim()).not.toBe("");
    expect(schoolNames[school].trim()).not.toBe("");
    expect(schoolLogos[school].src).toMatch(/^\/schools\/[a-z]+\.png$/);
    expect(existsSync(`public${schoolLogos[school].src}`)).toBe(true);
  });

  it("nhãn và tên riêng, hai nguồn cấp ĐHQGHN dùng chung logo", () => {
    for (const values of [
      Object.values(schoolLabels),
      Object.values(schoolNames),
    ]) {
      expect(new Set(values).size).toBe(schools.length);
    }
    expect(schoolLogos.VNU.src).toBe(schoolLogos.OTHER.src);
    expect(
      new Set(schools.filter((s) => s !== "VNU").map((s) => schoolLogos[s].src))
        .size,
    ).toBe(schools.length - 1);
    expect(schoolNames.OTHER).toBe(schoolLabels.OTHER);
  });
});
