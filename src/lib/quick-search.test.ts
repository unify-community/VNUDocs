import { describe, expect, it } from "vitest";
import { getSearchHref, MAX_QUERY_LENGTH, parseQuery } from "./quick-search";

describe("parseQuery", () => {
  it.each([
    [undefined, ""],
    [null, ""],
    ["   ", ""],
    ["  ctdl ", "ctdl"],
    [["gt1", "gt2"], "gt1"],
    [[], ""],
  ])("%j", (value, expected) => {
    expect(parseQuery(value)).toBe(expected);
  });

  it("cắt từ khóa quá dài", () => {
    expect(parseQuery("a".repeat(500))).toHaveLength(MAX_QUERY_LENGTH);
  });
});

describe("getSearchHref", () => {
  it.each(["<b>", "100%", "a & b", "C++", "#1?"])(
    "giữ nguyên ký tự đặc biệt: %s",
    (query) => {
      const url = new URL(getSearchHref(query), "https://vnudocs.test");
      expect(parseQuery(url.searchParams.get("q"))).toBe(query);
    },
  );
});
