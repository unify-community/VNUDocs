import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { getRankingRewards, type RankingTerm } from "@/lib/scoring";

const rankNames = ["Hạng nhất", "Hạng nhì", "Hạng ba"];

/** Thưởng của kỳ đang xem. Kỳ chưa có thưởng thì không hiện gì. */
export function RewardCard({ term }: { term: RankingTerm }) {
  const rewards = getRankingRewards(term);
  if (rewards.length === 0) return null;
  return (
    <section className="reward-card">
      <Heading level={2} type="display-3">
        Thưởng mỗi kỳ
      </Heading>
      <dl className="rewards">
        {rewards.map(({ rank, amount }) => (
          <div key={rank}>
            <dt>
              <span aria-hidden className="reward-stub">
                {rank}
              </span>
              <span className="reward-name">{rankNames[rank - 1]}</span>
            </dt>
            <dd>{amount}</dd>
          </div>
        ))}
      </dl>
      <Text as="p" display="block" className="rules-note">
        Mỗi kỳ dài hai quý. Thưởng tính theo thứ hạng lúc hết kỳ.
      </Text>
    </section>
  );
}
