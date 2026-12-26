import { describe, expect, it } from "vitest";
import { getPodium } from "./podium";
import type { LeaderboardEntry } from "./scoring";

const withRanks = (...ranks: number[]): LeaderboardEntry[] =>
  ranks.map((rank, index) => ({
    rank,
    userId: `mau-${index}`,
    nickname: `mau${index}`,
    avatarUrl: null,
    school: "UET",
    points: 100 - rank,
  }));

describe("getPodium", () => {
  it.each([
    [
      [1, 2, 3],
      ["high", "middle", "low"],
    ],
    [
      [1, 1, 3],
      ["high", "high", "low"],
    ],
    [
      [1, 2, 2],
      ["high", "middle", "middle"],
    ],
    [
      [1, 1, 1],
      ["high", "high", "high"],
    ],
  ])("hạng %j đứng ở bậc %j", (ranks, expected) => {
    expect(getPodium(withRanks(...ranks)).map(({ step }) => step)).toEqual(
      expected,
    );
  });

  it("chỉ lấy ba người đầu, kể cả khi người thứ tư bằng điểm", () => {
    expect(getPodium(withRanks(1, 1, 1, 1, 5))).toHaveLength(3);
  });

  it("chạy được khi ít hơn ba người hoặc chưa có ai", () => {
    expect(getPodium(withRanks(1, 2))).toHaveLength(2);
    expect(getPodium([])).toEqual([]);
  });
});
