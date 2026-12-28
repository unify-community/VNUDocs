import { describe, expect, it } from "vitest";
import { avatarTones, getAvatarTone } from "./avatar";

describe("màu nền avatar", () => {
  it("cố định theo id", () => {
    expect(getAvatarTone("user-01")).toBe(getAvatarTone("user-01"));
    expect(avatarTones).toContain(getAvatarTone(""));
  });

  it("dùng đủ các màu", () => {
    const tones = Array.from({ length: 30 }, (_, i) =>
      getAvatarTone(`user-${i}`),
    );
    expect(new Set(tones).size).toBe(avatarTones.length);
  });
});
