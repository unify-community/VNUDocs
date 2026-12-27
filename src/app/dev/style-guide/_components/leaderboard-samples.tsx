"use client";

import { useState } from "react";
import { LeaderboardTop, Standings } from "@/components/leaderboard/standings";
import { LeaderboardHead } from "@/components/leaderboard/term-picker";
import { PageBanner } from "@/components/site/page-banner";
import type { LeaderboardEntry, RankingTerm } from "@/lib/scoring";

const terms: RankingTerm[] = [
  { year: 2026, half: 2 },
  { year: 2026, half: 1 },
  { year: 2025, half: 2 },
  { year: 2025, half: 1 },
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

/** Số người trên bảng và số kỳ chọn được. */
const samples = [
  { people: 0, termCount: 4 },
  { people: 1, termCount: 3 },
  { people: 2, termCount: 2 },
  { people: 60, termCount: 1 },
];

function Sample({ people, termCount }: (typeof samples)[number]) {
  const [term, setTerm] = useState(terms[0]);
  const entries = createEntries(people);
  return (
    <section data-people={people}>
      <PageBanner layout="dusk">
        <LeaderboardHead
          terms={terms.slice(0, termCount)}
          term={term}
          onChange={setTerm}
          isSample
        />
        <LeaderboardTop entries={entries} />
      </PageBanner>
      <Standings entries={entries} term={term} />
    </section>
  );
}

export function LeaderboardSamples() {
  return samples.map((sample) => <Sample key={sample.people} {...sample} />);
}
