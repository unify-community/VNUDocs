import { Suspense } from "react";
import { Standings } from "@/components/leaderboard/standings";
import {
  CurrentLeaderboardHead,
  LeaderboardHead,
} from "@/components/leaderboard/term-picker";
import { LoadingCopy } from "@/components/loading-copy";
import { LeaderboardBanner } from "@/components/illustrations/banners";
import { PageBanner } from "@/components/site/page-banner";
import {
  getCurrentRankingTerm,
  getLeaderboard,
  getRankingTerms,
  isSampleData,
} from "@/lib/data";
import { parseRankingTerm } from "@/lib/scoring";
import { createPageMetadata } from "@/lib/site";

export const metadata = createPageMetadata({
  title: "Bảng xếp hạng",
  description:
    "100 người góp nhiều tài liệu nhất trên VNUDocs theo từng nửa năm, và cách tính điểm.",
  path: "/leaderboard",
});

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

type LeaderboardPageProps = PageProps<"/leaderboard">;

async function CurrentStandings({ searchParams }: LeaderboardPageProps) {
  const [{ term: value }, terms, currentTerm] = await Promise.all([
    searchParams,
    getRankingTerms(),
    getCurrentRankingTerm(),
  ]);
  const term = parseRankingTerm(value, terms, currentTerm);
  return <Standings term={term} entries={await getLeaderboard({ term })} />;
}

export default async function LeaderboardPage(props: LeaderboardPageProps) {
  const [terms, currentTerm] = await Promise.all([
    getRankingTerms(),
    getCurrentRankingTerm(),
  ]);
  const preview = await getLeaderboard({ term: currentTerm });
  return (
    <>
      <PageBanner art={<LeaderboardBanner className="banner-leaderboard" />}>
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
      </PageBanner>
      <Suspense
        fallback={
          <LoadingCopy>
            <Standings term={currentTerm} entries={preview} />
          </LoadingCopy>
        }
      >
        <CurrentStandings {...props} />
      </Suspense>
    </>
  );
}
