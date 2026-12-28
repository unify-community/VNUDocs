import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { schoolLogos } from "@/components/school-badge";
import { schoolLabels, schoolNames, schools } from "./labels";

describe("danh sách trường", () => {
  it("đủ 13 lựa chọn, không trùng, OTHER đứng cuối", () => {
    expect(schools).toHaveLength(13);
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

  it("mỗi trường một nhãn, một tên và một logo riêng", () => {
    for (const values of [
      Object.values(schoolLabels),
      Object.values(schoolNames),
      Object.values(schoolLogos).map(({ src }) => src),
    ]) {
      expect(new Set(values).size).toBe(schools.length);
    }
    expect(schoolNames.OTHER).toBe(schoolLabels.OTHER);
  });
});
