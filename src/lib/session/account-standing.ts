import { useCallback, useEffect, useState } from "react";
import { useLoaded, type Loaded } from "@/components/use-loaded";
import { getRankingPage } from "@/lib/client-api";
import {
  getRankingTermKey,
  LEADERBOARD_SIZE,
  type LeaderboardEntry,
  type RankingTerm,
} from "@/lib/scoring";
import type { OwnStanding } from "./own-standing";
import { useSession } from "./session-context";

/** Tìm một người từ vị trí `start`. null khi người đó không có trên bảng. */
export async function findStanding(
  term: string,
  userId: string,
  signal: AbortSignal,
  start = LEADERBOARD_SIZE,
): Promise<LeaderboardEntry | null> {
  for (let offset = start; ; offset += LEADERBOARD_SIZE) {
    const query = `term=${term}&limit=${LEADERBOARD_SIZE}&offset=${offset}`;
    const { entries } = await getRankingPage(query, signal);
    const own = entries.find((entry) => entry.userId === userId);
    if (own !== undefined) return own;
    if (entries.length < LEADERBOARD_SIZE) return null;
  }
}

export interface OwnRanking {
  /** null khi máy chủ không tính, vì tên không có trên bảng. */
  points: number | null;
  rank: number | null;
}

/** Điểm và hạng của tài khoản thật, tìm trên bảng xếp hạng. */
export function useAccountRanking(term: RankingTerm): Loaded<OwnRanking> {
  const { status, user } = useSession();
  const userId =
    status === "active" && user?.showOnLeaderboard ? user.id : null;
  const termKey = getRankingTermKey(term);
  return useLoaded(
    useCallback(
      async (signal: AbortSignal) => {
        if (userId === null) return { points: null, rank: null };
        const entry = await findStanding(termKey, userId, signal, 0);
        return { points: entry?.points ?? 0, rank: entry?.rank ?? null };
      },
      [termKey, userId],
    ),
  );
}

/** Hạng của tài khoản thật. `entries` là những người đầu bảng đã có trên trang. */
export function useAccountStanding(
  term: RankingTerm,
  entries: readonly LeaderboardEntry[],
): OwnStanding | null {
  const { status, user } = useSession();
  const userId =
    status === "active" && user?.showOnLeaderboard ? user.id : null;
  const listed = entries.find((entry) => entry.userId === userId);
  const isListComplete = entries.length < LEADERBOARD_SIZE;
  const termKey = getRankingTermKey(term);
  const key = `${userId}:${termKey}`;
  const [found, setFound] = useState<{
    key: string;
    entry: LeaderboardEntry | null;
  } | null>(null);

  const needsSearch = userId !== null && !listed && !isListComplete;
  useEffect(() => {
    if (!needsSearch || userId === null) return;
    const controller = new AbortController();
    findStanding(termKey, userId, controller.signal).then(
      (entry) => {
        if (!controller.signal.aborted) setFound({ key, entry });
      },
      // Chưa tìm được thì không hiện dòng riêng, bảng vẫn đủ.
      () => undefined,
    );
    return () => controller.abort();
  }, [needsSearch, termKey, userId, key]);

  if (userId === null || user === null) return null;
  if (listed !== undefined) return listed;
  if (needsSearch && found?.key !== key) return null;
  const { nickname, avatarUrl, school } = user;
  return (
    (needsSearch ? found?.entry : null) ?? {
      rank: null,
      userId,
      nickname,
      avatarUrl,
      school,
      points: 0,
    }
  );
}
