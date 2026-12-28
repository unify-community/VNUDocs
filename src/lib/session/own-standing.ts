import { useMemo } from "react";
import { MOCK_NOW } from "@/lib/data/mock/now";
import {
  buildLeaderboard,
  calculateTermPoints,
  type LeaderboardEntry,
  type RankingTerm,
} from "@/lib/scoring";
import type { Loaded } from "@/components/use-loaded";
import {
  useAccountRanking,
  useAccountStanding,
  type OwnRanking,
} from "./account-standing";
import { useDocumentChanges } from "./document-changes";
import { isMockMode } from "./mock-mode";
import { documentSeeds, userSeeds, voteSeeds } from "./mock-source";
import { useDeletedDocuments } from "./own-documents";
import { useSession } from "./session-provider";

export interface OwnStanding extends Omit<LeaderboardEntry, "rank"> {
  /** null khi chưa có điểm trong kỳ, nên chưa có hạng. */
  rank: number | null;
}

/**
 * Tài liệu người dùng đã tự xóa thì mất điểm, nên không còn được tính. Tài liệu
 * vừa được duyệt, tạm ẩn hay gỡ cũng đổi điểm theo.
 */
function useCountedDocuments() {
  const { user, isRecreated } = useSession();
  const deleted = useDeletedDocuments();
  const applyChanges = useDocumentChanges();
  const recreatedId = isRecreated ? user?.id : undefined;
  return useMemo(
    () =>
      documentSeeds
        .map(applyChanges)
        .filter(
          ({ id, uploaderId }) =>
            deleted[id] === undefined &&
            (recreatedId === undefined || uploaderId !== recreatedId),
        ),
    [applyChanges, deleted, recreatedId],
  );
}

/** Điểm trong kỳ của người đang đăng nhập, kể cả khi không hiện trên bảng. */
function useOwnPoints({ year, half }: RankingTerm): number {
  const { user } = useSession();
  const documents = useCountedDocuments();
  return useMemo(() => {
    if (user === null) return 0;
    const term = { year, half };
    const points = calculateTermPoints(documents, voteSeeds, userSeeds, term);
    return points.get(user.id) ?? 0;
  }, [documents, user, year, half]);
}

function useMockStanding({ year, half }: RankingTerm): OwnStanding | null {
  const { status, user } = useSession();
  const documents = useCountedDocuments();
  return useMemo(() => {
    if (status !== "active" || !user?.showOnLeaderboard) return null;
    const entry = buildLeaderboard({
      users: userSeeds.map((item) => (item.id === user.id ? user : item)),
      documents,
      votes: voteSeeds,
      term: { year, half },
      now: MOCK_NOW,
    }).find(({ userId }) => userId === user.id);
    const { id: userId, nickname, avatarUrl, school } = user;
    return (
      entry ?? { rank: null, userId, nickname, avatarUrl, school, points: 0 }
    );
  }, [status, user, documents, year, half]);
}

function useMockRanking(term: RankingTerm): Loaded<OwnRanking> {
  const points = useOwnPoints(term);
  const rank = useMockStanding(term)?.rank ?? null;
  return { status: "ready", value: { points, rank }, reload: () => undefined };
}

/** Điểm và hạng trong kỳ của người đang đăng nhập, cho thẻ thư viện. */
export const useOwnRanking = isMockMode ? useMockRanking : useAccountRanking;

/**
 * Hạng của người đang đăng nhập, kể cả khi ở ngoài LEADERBOARD_SIZE người đầu.
 * null khi là khách, đang bị khóa hoặc chưa chọn hiện tên.
 */
export const useOwnStanding: (
  term: RankingTerm,
  /** Những người đầu bảng đã có trên trang. */
  entries: readonly LeaderboardEntry[],
) => OwnStanding | null = isMockMode ? useMockStanding : useAccountStanding;
