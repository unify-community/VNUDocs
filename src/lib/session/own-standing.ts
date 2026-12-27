import { useMemo } from "react";
import { mockDocuments } from "@/lib/data/mock/documents";
import { MOCK_NOW } from "@/lib/data/mock/now";
import { mockUsers } from "@/lib/data/mock/users";
import { mockVotes } from "@/lib/data/mock/votes";
import {
  buildLeaderboard,
  type LeaderboardEntry,
  type RankingTerm,
} from "@/lib/scoring";
import { useSession } from "./session-provider";

export interface OwnStanding extends Omit<LeaderboardEntry, "rank"> {
  /** null khi chưa có điểm trong kỳ, nên chưa có hạng. */
  rank: number | null;
}

/**
 * Hạng của người đang đăng nhập, kể cả khi ở ngoài LEADERBOARD_SIZE người đầu.
 * null khi là khách, đang bị khóa hoặc chưa chọn hiện tên. Backend tính ở server
 * và chỉ trả dòng của chính người đó.
 */
export function useOwnStanding({ year, half }: RankingTerm): OwnStanding | null {
  const { status, user } = useSession();
  return useMemo(() => {
    if (status !== "active" || !user?.showOnLeaderboard) return null;
    const entry = buildLeaderboard({
      users: mockUsers.map((item) => (item.id === user.id ? user : item)),
      documents: mockDocuments,
      votes: mockVotes,
      term: { year, half },
      now: MOCK_NOW,
    }).find(({ userId }) => userId === user.id);
    const { id: userId, nickname, avatarUrl, school } = user;
    return entry ?? { rank: null, userId, nickname, avatarUrl, school, points: 0 };
  }, [status, user, year, half]);
}
