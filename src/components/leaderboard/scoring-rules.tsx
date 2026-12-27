import { scoringRules } from "@/lib/scoring";

/** Bảng cộng trừ điểm trong thẻ vàng ở trang chủ và trang bảng xếp hạng. */
export function ScoringRules() {
  return (
    <dl className="rules">
      {scoringRules.map(({ points, reason }) => (
        <div key={reason}>
          <dt>{reason}</dt>
          <dd>{points}</dd>
        </div>
      ))}
    </dl>
  );
}
