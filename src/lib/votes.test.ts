import { describe, expect, it } from "vitest";
import { countVotes } from "./votes";

const counts = { upvotes: 5, downvotes: 1 };

describe("countVotes", () => {
  it("giữ nguyên khi lựa chọn không đổi", () => {
    expect(countVotes(counts, 1, 1)).toEqual(counts);
    expect(countVotes(counts, 0, 0)).toEqual(counts);
  });

  it("cộng vote mới", () => {
    expect(countVotes(counts, 0, 1)).toEqual({ upvotes: 6, downvotes: 1 });
    expect(countVotes(counts, 0, -1)).toEqual({ upvotes: 5, downvotes: 2 });
  });

  it("trừ vote đã bỏ", () => {
    expect(countVotes(counts, 1, 0)).toEqual({ upvotes: 4, downvotes: 1 });
  });

  it("chuyển vote sang phía kia", () => {
    expect(countVotes(counts, 1, -1)).toEqual({ upvotes: 4, downvotes: 2 });
  });
});
