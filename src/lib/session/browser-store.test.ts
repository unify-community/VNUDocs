import { describe, expect, it } from "vitest";
import { isTrue, parseRecord } from "./browser-store";

describe("parseRecord", () => {
  it("đọc lại các mục đúng kiểu", () => {
    expect(parseRecord('{"a:1":true,"a:2":true}', isTrue)).toEqual({
      "a:1": true,
      "a:2": true,
    });
  });

  it("bỏ riêng mục sai kiểu", () => {
    expect(parseRecord('{"a:1":true,"a:2":"x","a:3":null}', isTrue)).toEqual({
      "a:1": true,
    });
  });

  it.each(["", "không phải json", "null", "3", "a:1,a:2"])(
    "coi như trống khi chuỗi đã lưu là %j",
    (stored) => {
      expect(parseRecord(stored, isTrue)).toEqual({});
    },
  );
});
