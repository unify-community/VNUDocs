"use client";

import { useState } from "react";
import { Board } from "@/components/leaderboard/standings";
import { LeaderboardHead } from "@/components/leaderboard/term-picker";
import { PageBanner } from "@/components/site/page-banner";
import type { LeaderboardEntry, RankingTerm } from "@/lib/scoring";
import type { OwnStanding } from "@/lib/session/own-standing";

const terms: RankingTerm[] = [
  { year: 2028, half: 2 },
  { year: 2028, half: 1 },
  { year: 2027, half: 2 },
  { year: 2027, half: 1 },
];

const createEntries = (count: number): LeaderboardEntry[] =>
  Array.from({ length: count }, (_, index) => ({
    rank: index + 1,
    userId: `mau-hang-${index}`,
    nickname: `nguoimau${index + 1}`,
    avatarUrl: null,
    school: "UET",
    points: 200 - index,
  }));

const createOwn = (rank: number | null, points: number): OwnStanding => ({
  rank,
  points,
  userId: "mau-ban",
  nickname: "banmau",
  avatarUrl: null,
  school: "OTHER",
});

/** Số người trên bảng, số kỳ chọn được, dòng của người đang xem. */
const samples = [
  { people: 0, termCount: 4, own: null },
  { people: 2, termCount: 3, own: createOwn(null, 0) },
  { people: 100, termCount: 2, own: createOwn(128, 3) },
];

function Sample({ people, termCount, own }: (typeof samples)[number]) {
  const [term, setTerm] = useState(terms[0]);
  const entries = createEntries(people);
  return (
    <section data-people={people}>
      <PageBanner>
        <LeaderboardHead
          terms={terms.slice(0, termCount)}
          term={term}
          onChange={setTerm}
          isSample
        />
      </PageBanner>
      <div className="standings-body">
        <div className="home-container">
          <Board entries={entries} own={own} term={term} />
        </div>
      </div>
    </section>
  );
}

export function LeaderboardSamples() {
  return samples.map((sample) => <Sample key={sample.people} {...sample} />);
}
