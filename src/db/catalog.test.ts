import { expect, it } from "vitest";
import { courses } from "../lib/data/courses";
import { schools } from "../lib/labels";
import { catalog } from "./catalog";
import rows from "./catalog.json";
import sources from "./catalog-sources.json";

it("has unique course links, valid school codes and documented sources", () => {
  expect(new Set(catalog.map((c) => c.slug)).size).toBe(rows.length);
  const urls = new Map(Object.entries(sources));
  for (const row of rows) {
    expect(schools).toContain(row.school);
    expect(urls.get(row.source)).toMatch(/^https?:\/\//);
    expect(row.name.trim()).toBeTruthy();
    expect(row.credits).toBeGreaterThan(0);
  }
});

it("keeps existing UET links and the ULIS QH-2025 replacement", () => {
  const bySlug = new Map(catalog.map((c) => [c.slug, c]));
  for (const { slug, code, credits } of courses) {
    expect(bySlug.get(slug)).toMatchObject({ school: "UET", code, credits });
  }
  expect(bySlug.get("ulis-vnu1001")?.credits).toBe(3);
  expect(bySlug.has("ulis-int1004")).toBe(false);
});
