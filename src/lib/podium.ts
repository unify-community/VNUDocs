import type { LeaderboardEntry } from "./scoring";

export type PodiumStep = "high" | "middle" | "low";

const steps: Record<number, PodiumStep> = { 1: "high", 2: "middle", 3: "low" };

/**
 * Ba người đầu bảng, theo thứ tự hạng. Độ cao của bục đi theo hạng chứ không
 * theo vị trí, nên người bằng điểm luôn đứng cao bằng nhau.
 */
export function getPodium(
  entries: readonly LeaderboardEntry[],
): { entry: LeaderboardEntry; step: PodiumStep }[] {
  return entries
    .slice(0, 3)
    .map((entry) => ({ entry, step: steps[entry.rank] ?? "low" }));
}
