import { Suspense } from "react";
import type { Metadata } from "next";
import { LeaderboardTop, Standings } from "@/components/leaderboard/standings";
import {
  CurrentLeaderboardHead,
  LeaderboardHead,
} from "@/components/leaderboard/term-picker";
import { LoadingCopy } from "@/components/loading-copy";
import { PageBanner } from "@/components/site/page-banner";
import {
  getCurrentRankingTerm,
  getLeaderboard,
  getRankingTerms,
  isSampleData,
} from "@/lib/data";
import {
  parseRankingTerm,
  type LeaderboardEntry,
  type RankingTerm,
} from "@/lib/scoring";

export const metadata: Metadata = {
  title: "Bảng xếp hạng | VNUDocs",
  description:
    "Người góp nhiều tài liệu nhất trên VNUDocs theo từng nửa năm, và cách tính điểm.",
};

type LeaderboardPageProps = PageProps<"/leaderboard">;

interface Board {
  term: RankingTerm;
  entries: LeaderboardEntry[];
}

async function loadBoard(
  searchParams: LeaderboardPageProps["searchParams"],
): Promise<Board> {
  const [{ term: value }, terms, currentTerm] = await Promise.all([
    searchParams,
    getRankingTerms(),
    getCurrentRankingTerm(),
  ]);
  const term = parseRankingTerm(value, terms, currentTerm);
  return { term, entries: await getLeaderboard({ term }) };
}

async function BoardTop({ board }: { board: Promise<Board> }) {
  return <LeaderboardTop entries={(await board).entries} />;
}

async function BoardStandings({ board }: { board: Promise<Board> }) {
  return <Standings {...await board} />;
}

export default async function LeaderboardPage({
  searchParams,
}: LeaderboardPageProps) {
  const board = loadBoard(searchParams);
  const [terms, currentTerm] = await Promise.all([
    getRankingTerms(),
    getCurrentRankingTerm(),
  ]);
  const preview = await getLeaderboard({ term: currentTerm });
  return (
    <>
      <PageBanner layout="dusk">
        <Suspense
          fallback={
            <LoadingCopy>
              <LeaderboardHead
                terms={terms}
                term={currentTerm}
                isSample={isSampleData}
              />
            </LoadingCopy>
          }
        >
          <CurrentLeaderboardHead
            terms={terms}
            currentTerm={currentTerm}
            isSample={isSampleData}
          />
        </Suspense>
        <Suspense
          fallback={
            <LoadingCopy>
              <LeaderboardTop entries={preview} />
            </LoadingCopy>
          }
        >
          <BoardTop board={board} />
        </Suspense>
      </PageBanner>
      <Suspense
        fallback={
          <LoadingCopy>
            <Standings term={currentTerm} entries={preview} />
          </LoadingCopy>
        }
      >
        <BoardStandings board={board} />
      </Suspense>
    </>
  );
}
