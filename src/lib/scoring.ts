import type { Document, IsoDateTime, School, User, Vote } from "./types";

/** Kỳ xếp hạng, khác với "Kỳ học" của tài liệu và học kỳ dự kiến của môn. */
export interface RankingTerm {
  year: number;
  half: 1 | 2;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  nickname: string;
  avatarUrl: string | null;
  school: School;
  points: number;
}

export const APPROVED_DOCUMENT_POINTS = 5;

/** Bảng xếp hạng chỉ hiện chừng này người đầu. */
export const LEADERBOARD_SIZE = 100;

export const rankingStartNotice =
  "Bảng xếp hạng chính thức tính điểm từ ngày 1/1/2027.";

/** Quy tắc điểm, hiện ở trang chủ và trang bảng xếp hạng. */
export const scoringRules = [
  { reason: "Tài liệu được duyệt", points: `+${APPROVED_DOCUMENT_POINTS}` },
  { reason: "Mỗi upvote", points: "+1" },
  { reason: "Mỗi downvote", points: "−1" },
] as const;

/** Kỳ đầu tiên có thưởng. Bảng của các kỳ trước không ghi thưởng. */
const FIRST_REWARD_TERM: RankingTerm = { year: 2026, half: 2 };

/** Tiền thưởng mỗi kỳ (hai quý), theo thứ tự hạng 1, 2, 3. Đơn vị: đồng. */
const rewards = [100_000, 50_000, 10_000] as const;

export interface RankingReward {
  rank: number;
  amount: string;
}

/** Phần thưởng của một kỳ, đã viết sẵn để hiện; rỗng nếu kỳ đó chưa có thưởng. */
export function getRankingRewards(term: RankingTerm): RankingReward[] {
  const isBefore =
    term.year < FIRST_REWARD_TERM.year ||
    (term.year === FIRST_REWARD_TERM.year &&
      term.half < FIRST_REWARD_TERM.half);
  if (isBefore) return [];
  return rewards.map((amount, index) => ({
    rank: index + 1,
    amount: `${amount.toLocaleString("vi-VN")}đ`,
  }));
}

// Việt Nam dùng UTC+7 quanh năm, không có giờ mùa hè.
const VIETNAM_OFFSET_MS = 7 * 60 * 60 * 1000;

export function toTimestamp(value: IsoDateTime): number {
  const timestamp = Date.parse(value);
  if (Number.isNaN(timestamp)) {
    throw new RangeError(`Thời điểm không hợp lệ: ${value}`);
  }
  return timestamp;
}

/** Năm và tháng (1 đến 12) theo giờ Việt Nam. */
export function toVietnamDate(value: IsoDateTime): {
  year: number;
  month: number;
} {
  const vietnamTime = new Date(toTimestamp(value) + VIETNAM_OFFSET_MS);
  return {
    year: vietnamTime.getUTCFullYear(),
    month: vietnamTime.getUTCMonth() + 1,
  };
}

export function getRankingTerm(value: IsoDateTime): RankingTerm {
  const { year, month } = toVietnamDate(value);
  return { year, half: month <= 6 ? 1 : 2 };
}

export function isSameTerm(a: RankingTerm, b: RankingTerm): boolean {
  return a.year === b.year && a.half === b.half;
}

export function getRankingTermLabel({ year, half }: RankingTerm): string {
  return `${half === 1 ? "Nửa đầu năm" : "Nửa cuối năm"} ${year}`;
}

export function getRankingTermRange({ year, half }: RankingTerm): string {
  return half === 1 ? `Từ 1/1 đến 30/6/${year}` : `Từ 1/7 đến 31/12/${year}`;
}

/** Cách viết kỳ trên URL: 2026-2 là nửa cuối năm 2026. */
export function getRankingTermKey({ year, half }: RankingTerm): string {
  return `${year}-${half}`;
}

/** Giá trị sai hoặc kỳ không có trong danh sách thì về kỳ hiện tại. */
export function parseRankingTerm(
  value: string | string[] | null | undefined,
  terms: readonly RankingTerm[],
  current: RankingTerm,
): RankingTerm {
  return terms.find((term) => getRankingTermKey(term) === value) ?? current;
}

/** Các kỳ từ kỳ của mốc đầu tiên đến kỳ của mốc cuối, mới nhất đứng trước. */
export function listRankingTerms(
  first: IsoDateTime,
  last: IsoDateTime,
): RankingTerm[] {
  const toIndex = ({ year, half }: RankingTerm) => year * 2 + half - 1;
  const firstIndex = toIndex(getRankingTerm(first));
  const terms: RankingTerm[] = [];
  for (let i = toIndex(getRankingTerm(last)); i >= firstIndex; i -= 1) {
    terms.push({ year: Math.floor(i / 2), half: i % 2 === 0 ? 1 : 2 });
  }
  return terms;
}

/** Cảnh cáo không phải là khóa. Khóa tạm hết hiệu lực đúng lúc tới ngày mở. */
export function isUserLocked(
  user: Pick<User, "lock">,
  now: IsoDateTime,
): boolean {
  if (user.lock === null || user.lock.level === "warning") return false;
  if (user.lock.level === "permanent" || user.lock.unlockAt === null) {
    return true;
  }
  return toTimestamp(now) < toTimestamp(user.lock.unlockAt);
}

/**
 * Vote đang có hiệu lực: lần vote mới nhất của mỗi người cho mỗi tài liệu, trừ
 * vote của tài khoản bị khóa vĩnh viễn. Khóa tạm và cảnh cáo vẫn được tính.
 */
export function getEffectiveVotes(
  votes: readonly Vote[],
  users: readonly User[],
): Vote[] {
  const excludedUserIds = new Set(
    users
      .filter((user) => user.lock?.level === "permanent")
      .map((user) => user.id),
  );
  const latest = new Map<string, Vote>();
  for (const vote of votes) {
    if (excludedUserIds.has(vote.userId)) continue;
    const key = JSON.stringify([vote.userId, vote.documentId]);
    const current = latest.get(key);
    if (
      current === undefined ||
      toTimestamp(vote.votedAt) >= toTimestamp(current.votedAt)
    ) {
      latest.set(key, vote);
    }
  }
  return [...latest.values()];
}

interface TermScore {
  points: number;
  /** Lúc điểm đổi lần cuối, tức là lúc đạt số điểm đang có. */
  reachedAt: number;
}

/** Điểm trong một kỳ của từng người đăng, đã áp mức sàn 0. */
function calculateTermScores(
  documents: readonly Document[],
  votes: readonly Vote[],
  users: readonly User[],
  term: RankingTerm,
): Map<string, TermScore> {
  const uploaderByDocument = new Map<string, string>();
  const scores = new Map<string, TermScore>();
  const add = (userId: string, points: number, at: IsoDateTime) => {
    const score = scores.get(userId);
    scores.set(userId, {
      points: (score?.points ?? 0) + points,
      reachedAt: Math.max(score?.reachedAt ?? 0, toTimestamp(at)),
    });
  };

  for (const document of documents) {
    if (document.status !== "published" || document.uploaderId === null) {
      continue;
    }
    uploaderByDocument.set(document.id, document.uploaderId);
    if (
      document.approvedAt !== null &&
      isSameTerm(getRankingTerm(document.approvedAt), term)
    ) {
      add(document.uploaderId, APPROVED_DOCUMENT_POINTS, document.approvedAt);
    }
  }

  for (const vote of getEffectiveVotes(votes, users)) {
    const uploaderId = uploaderByDocument.get(vote.documentId);
    if (uploaderId === undefined || uploaderId === vote.userId) continue;
    if (isSameTerm(getRankingTerm(vote.votedAt), term)) {
      add(uploaderId, vote.value, vote.votedAt);
    }
  }

  // Chỉ áp mức sàn sau khi đã cộng hết điểm trong kỳ.
  for (const score of scores.values()) {
    score.points = Math.max(0, score.points);
  }
  return scores;
}

export function calculateTermPoints(
  ...input: Parameters<typeof calculateTermScores>
): Map<string, number> {
  return new Map(
    [...calculateTermScores(...input)].map(([userId, { points }]) => [
      userId,
      points,
    ]),
  );
}

export interface LeaderboardInput {
  users: readonly User[];
  documents: readonly Document[];
  votes: readonly Vote[];
  term: RankingTerm;
  now: IsoDateTime;
}

/**
 * Mọi người có điểm trong kỳ, mỗi người một hạng, không tách theo trường. Bằng
 * điểm thì ai đạt số điểm đó trước đứng trên.
 */
export function buildLeaderboard({
  users,
  documents,
  votes,
  term,
  now,
}: LeaderboardInput): LeaderboardEntry[] {
  const scores = calculateTermScores(documents, votes, users, term);
  return users
    .filter((user) => user.showOnLeaderboard && !isUserLocked(user, now))
    .flatMap((user) => {
      const score = scores.get(user.id);
      return score && score.points > 0 ? [{ user, ...score }] : [];
    })
    .sort(
      (a, b) =>
        b.points - a.points ||
        a.reachedAt - b.reachedAt ||
        a.user.nickname.localeCompare(b.user.nickname, "vi"),
    )
    .map(({ user, points }, index) => ({
      rank: index + 1,
      userId: user.id,
      nickname: user.nickname,
      avatarUrl: user.avatarUrl,
      school: user.school,
      points,
    }));
}
