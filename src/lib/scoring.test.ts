import { describe, expect, it } from "vitest";
import {
  buildLeaderboard,
  calculateTermPoints,
  getEffectiveVotes,
  getRankingRewards,
  getRankingTerm,
  getRankingTermKey,
  getRankingTermLabel,
  getRankingTermRange,
  isUserLocked,
  listRankingTerms,
  parseRankingTerm,
  type RankingTerm,
} from "./scoring";
import type { Document, LockLevel, User, Vote, VoteValue } from "./types";

const H1: RankingTerm = { year: 2026, half: 1 };
const H2: RankingTerm = { year: 2026, half: 2 };
const NOW = "2026-12-26T12:00:00+07:00";
const JUNE = "2026-06-15T09:00:00+07:00";
const JULY = "2026-07-15T09:00:00+07:00";

const makeUser = (id: string, overrides: Partial<User> = {}): User => ({
  id,
  nickname: id,
  avatarUrl: null,
  school: "UET",
  faculty: "Khoa mẫu",
  cohort: "K68",
  role: "student",
  showOnLeaderboard: true,
  lock: null,
  ...overrides,
});

const makeDocument = (overrides: Partial<Document> = {}): Document => ({
  id: "doc",
  title: "[Mẫu] Tài liệu",
  type: "note",
  format: "pdf",
  status: "published",
  courseSlug: "uet-cs1058",
  uploaderId: "owner",
  studyTerm: null,
  pageCount: 1,
  sizeBytes: 1024,
  uploadedAt: JUNE,
  approvedAt: JUNE,
  rejectedAt: null,
  rejectionReason: null,
  ...overrides,
});

const makeVotes = (
  count: number,
  value: VoteValue,
  votedAt: string,
  prefix: string,
): Vote[] =>
  Array.from({ length: count }, (_, index) => ({
    userId: `${prefix}-${index}`,
    documentId: "doc",
    value,
    votedAt,
  }));

const ownerPoints = (
  documents: Document[],
  votes: Vote[],
  term: RankingTerm,
  users: User[] = [],
): number =>
  calculateTermPoints(documents, votes, users, term).get("owner") ?? 0;

describe("kỳ xếp hạng theo giờ Việt Nam", () => {
  it.each([
    ["2026-06-30T16:59:59Z", { year: 2026, half: 1 }],
    ["2026-06-30T17:00:00Z", { year: 2026, half: 2 }],
    ["2026-12-31T16:59:59Z", { year: 2026, half: 2 }],
    ["2026-12-31T17:00:00Z", { year: 2027, half: 1 }],
  ])("%s", (value, term) => {
    expect(getRankingTerm(value)).toEqual(term);
  });

  it("có nhãn tiếng Việt", () => {
    expect(getRankingTermLabel(H1)).toBe("Nửa đầu năm 2026");
    expect(getRankingTermLabel(H2)).toBe("Nửa cuối năm 2026");
  });

  it("liệt kê các kỳ, mới nhất đứng trước", () => {
    expect(listRankingTerms("2025-08-01T00:00:00+07:00", NOW)).toEqual([
      H2,
      H1,
      { year: 2025, half: 2 },
    ]);
  });

  it("báo lỗi khi thời điểm không hợp lệ", () => {
    expect(() => getRankingTerm("không phải ngày")).toThrow(RangeError);
  });
});

describe("phần thưởng", () => {
  it("ba hạng đầu của mỗi kỳ có thưởng, từ nửa cuối năm 2026", () => {
    const expected = [
      { rank: 1, amount: "100.000đ" },
      { rank: 2, amount: "50.000đ" },
      { rank: 3, amount: "10.000đ" },
    ];
    expect(getRankingRewards(H1)).toEqual([]);
    expect(getRankingRewards(H2)).toEqual(expected);
    expect(getRankingRewards({ year: 2027, half: 1 })).toEqual(expected);
  });
});

describe("điểm trong kỳ", () => {
  it("duyệt tháng 6, có 5 upvote và 2 downvote trong tháng 7", () => {
    const votes = [
      ...makeVotes(5, 1, JULY, "up"),
      ...makeVotes(2, -1, JULY, "down"),
    ];
    expect(ownerPoints([makeDocument()], votes, H1)).toBe(5);
    expect(ownerPoints([makeDocument()], votes, H2)).toBe(3);
  });

  it("không xuống dưới 0", () => {
    const votes = makeVotes(4, -1, JULY, "down");
    expect(ownerPoints([makeDocument()], votes, H2)).toBe(0);
  });

  it("cộng hết các tài liệu rồi mới áp mức sàn", () => {
    const documents = [
      makeDocument(),
      makeDocument({ id: "doc-2", approvedAt: JULY }),
    ];
    const votes = makeVotes(4, -1, JULY, "down");
    expect(ownerPoints(documents, votes, H2)).toBe(1);
  });

  it("bỏ qua vote cho tài liệu của chính mình", () => {
    const votes: Vote[] = [
      { userId: "owner", documentId: "doc", value: 1, votedAt: JUNE },
    ];
    expect(ownerPoints([makeDocument()], votes, H1)).toBe(5);
  });

  it("đổi vote sang kỳ khác thì chỉ tính vào kỳ của ngày đổi", () => {
    const before: Vote = {
      userId: "voter",
      documentId: "doc",
      value: 1,
      votedAt: JUNE,
    };
    const after: Vote = { ...before, value: -1, votedAt: JULY };
    const documents = [
      makeDocument(),
      makeDocument({ id: "doc-2", approvedAt: JULY }),
    ];
    expect(ownerPoints(documents, [before], H1)).toBe(6);
    expect(ownerPoints(documents, [after], H1)).toBe(5);
    expect(ownerPoints(documents, [after], H2)).toBe(4);
    // Dữ liệu còn sót bản ghi cũ thì vẫn chỉ lần vote mới nhất có hiệu lực.
    expect(ownerPoints(documents, [after, before], H1)).toBe(5);
    expect(ownerPoints(documents, [after, before], H2)).toBe(4);
  });

  it.each(["uploading", "pending", "rejected", "hidden", "removed"] as const)(
    "tài liệu %s không tính cả +5 lẫn vote",
    (status) => {
      const votes = makeVotes(3, 1, JUNE, "up");
      expect(ownerPoints([makeDocument({ status })], votes, H1)).toBe(0);
    },
  );
});

describe("vote của tài khoản bị xử lý", () => {
  const votes = [
    ...makeVotes(1, 1, JUNE, "binh-thuong"),
    ...makeVotes(1, 1, JUNE, "bi-xu-ly"),
  ];
  const withLevel = (level: LockLevel, unlockAt: string | null = null) => [
    makeUser("bi-xu-ly-0", { lock: { level, reason: "", unlockAt } }),
  ];

  it.each([
    ["warning", 2],
    ["temporary", 2],
    ["permanent", 1],
  ] as const)("%s: còn %i vote có hiệu lực", (level, count) => {
    const users = withLevel(level, level === "temporary" ? JULY : null);
    expect(getEffectiveVotes(votes, users)).toHaveLength(count);
    expect(ownerPoints([makeDocument()], votes, H1, users)).toBe(5 + count);
  });

  it("bỏ cả downvote của tài khoản khóa vĩnh viễn", () => {
    const down = makeVotes(1, -1, JUNE, "bi-xu-ly");
    const users = withLevel("permanent");
    expect(ownerPoints([makeDocument()], down, H1)).toBe(4);
    expect(ownerPoints([makeDocument()], down, H1, users)).toBe(5);
  });

  it("bảng xếp hạng cũng bỏ các vote này", () => {
    const board = buildLeaderboard({
      users: [makeUser("owner"), ...withLevel("permanent")],
      documents: [makeDocument()],
      votes,
      term: H1,
      now: NOW,
    });
    expect(board.map(({ nickname, points }) => [nickname, points])).toEqual([
      ["owner", 6],
    ]);
  });
});

describe("khóa tài khoản", () => {
  const withLock = (lock: User["lock"]) => makeUser("a", { lock });

  it("cảnh cáo không phải là khóa", () => {
    const user = withLock({ level: "warning", reason: "", unlockAt: null });
    expect(isUserLocked(user, NOW)).toBe(false);
  });

  it("khóa tạm hết hiệu lực khi tới ngày mở", () => {
    const user = withLock({ level: "temporary", reason: "", unlockAt: NOW });
    expect(isUserLocked(user, "2026-12-26T11:59:59+07:00")).toBe(true);
    expect(isUserLocked(user, NOW)).toBe(false);
  });
});

describe("bảng xếp hạng", () => {
  const pointsFor = (userId: string, upvotes: number) => {
    const id = `doc-${userId}`;
    return {
      document: makeDocument({ id, uploaderId: userId }),
      votes: makeVotes(upvotes, 1, JUNE, `voter-${userId}`).map((vote) => ({
        ...vote,
        documentId: id,
      })),
    };
  };

  const build = (users: User[], upvotes: number[]) => {
    const items = users.map((user, i) => pointsFor(user.id, upvotes[i] ?? 0));
    return buildLeaderboard({
      users,
      documents: items.map(({ document }) => document),
      votes: items.flatMap(({ votes }) => votes),
      term: H1,
      now: NOW,
    });
  };

  it("bằng điểm và cùng lúc thì xếp theo nickname, mỗi người một hạng", () => {
    const users = ["d", "c", "b", "a"].map((id) => makeUser(id));
    const board = build(users, [1, 3, 3, 5]);
    expect(
      board.map(({ rank, nickname, points }) => [rank, nickname, points]),
    ).toEqual([
      [1, "a", 10],
      [2, "b", 8],
      [3, "c", 8],
      [4, "d", 6],
    ]);
  });

  it("bằng điểm thì ai đạt số điểm đó trước đứng trên", () => {
    const early = makeDocument({ id: "som", uploaderId: "z-som" });
    const late = makeDocument({
      id: "muon",
      uploaderId: "a-muon",
      approvedAt: "2026-06-20T09:00:00+07:00",
    });
    const vote = (documentId: string, votedAt: string): Vote => ({
      userId: "voter",
      documentId,
      value: 1,
      votedAt,
    });
    const rank = (votes: Vote[]) =>
      buildLeaderboard({
        users: [makeUser("a-muon"), makeUser("z-som")],
        documents: [late, early],
        votes,
        term: H1,
        now: NOW,
      }).map(({ userId }) => userId);
    expect(rank([])).toEqual(["z-som", "a-muon"]);
    // Được duyệt trước nhưng lên 6 điểm sau thì đứng dưới.
    expect(
      rank([
        vote("som", "2026-06-25T09:00:00+07:00"),
        vote("muon", "2026-06-21T09:00:00+07:00"),
      ]),
    ).toEqual(["a-muon", "z-som"]);
  });

  it("không hiện người bị khóa và người không tham gia", () => {
    const users = [
      makeUser("hien"),
      makeUser("canh-cao", {
        lock: { level: "warning", reason: "", unlockAt: null },
      }),
      makeUser("khoa-tam", {
        lock: {
          level: "temporary",
          reason: "",
          unlockAt: "2027-01-10T00:00:00+07:00",
        },
      }),
      makeUser("khoa-han", {
        lock: { level: "permanent", reason: "", unlockAt: null },
      }),
      makeUser("khong-tham-gia", { showOnLeaderboard: false }),
    ];
    const board = build(users, [0, 0, 5, 5, 5]);
    expect(board.map(({ nickname }) => nickname)).toEqual(["canh-cao", "hien"]);
  });

  it("không hiện người 0 điểm", () => {
    const board = buildLeaderboard({
      users: [makeUser("owner"), makeUser("chua-dang")],
      documents: [makeDocument()],
      votes: makeVotes(3, -1, JULY, "down"),
      term: H2,
      now: NOW,
    });
    expect(board).toEqual([]);
  });
});

describe("kỳ xếp hạng trên URL", () => {
  const terms = [H2, H1];

  it("đọc lại đúng kỳ đã ghi", () => {
    for (const term of terms) {
      expect(parseRankingTerm(getRankingTermKey(term), terms, H2)).toEqual(
        term,
      );
    }
  });

  it.each([null, undefined, "", "2026", "2026-3", "2026-02", "2025-1", "abc"])(
    "giá trị sai thì về kỳ hiện tại: %s",
    (value) => {
      expect(parseRankingTerm(value, terms, H2)).toEqual(H2);
    },
  );

  it("tham số lặp lại thì về kỳ hiện tại", () => {
    expect(parseRankingTerm(["2026-1", "2026-2"], terms, H2)).toEqual(H2);
  });

  it("khoảng ngày của hai nửa năm", () => {
    expect(getRankingTermRange(H1)).toBe("Từ 1/1 đến 30/6/2026");
    expect(getRankingTermRange(H2)).toBe("Từ 1/7 đến 31/12/2026");
  });
});
