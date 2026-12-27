import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { emptyLeaderboardText, Podium } from "@/components/leaderboard/podium";
import { ScoringRules } from "@/components/leaderboard/scoring-rules";
import { Reveal } from "@/components/motion/reveal";
import { UploadButton } from "@/components/site/upload-button";
import { SoftGradient } from "@/components/soft-gradient";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import type { LeaderboardEntry } from "@/lib/scoring";

function RunnersUp({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ol className="runners">
      {entries.map((entry) => (
        <li key={entry.userId}>
          <span className="runner-rank">
            <VisuallyHidden>Hạng </VisuallyHidden>
            {entry.rank}
          </span>
          <UserAvatar {...entry} size={48} isDecorative />
          <span className="runner-name">
            {entry.nickname}
            <VisuallyHidden>, {schoolLabels[entry.school]}</VisuallyHidden>
          </span>
          <span className="runner-points">{entry.points} điểm</span>
        </li>
      ))}
    </ol>
  );
}

export function Contributors({
  entries,
  caption,
}: {
  /** Năm người đầu của kỳ, xếp theo hạng. */
  entries: LeaderboardEntry[];
  caption: string;
}) {
  const runnersUp = entries.slice(3);
  return (
    <section className="contributors on-dark">
      <SoftGradient layout="dusk" fade="both" />
      <div className="home-container">
        <Reveal className="home-header">
          <div>
            <Heading level={2} type="display-2">
              Ai góp nhiều nhất kỳ này?
            </Heading>
            <Text as="p" display="block" type="large" className="mt-2.5">
              {caption}
            </Text>
          </div>
          <Link
            href="/leaderboard"
            type="inherit"
            color="inherit"
            hasUnderline
            className="home-link"
          >
            Xem cả bảng xếp hạng
          </Link>
        </Reveal>

        <Reveal className="contributors-grid">
          <div className="board">
            {entries.length === 0 ? (
              <Text as="p" display="block" type="large">
                {emptyLeaderboardText}
              </Text>
            ) : (
              <Podium entries={entries} />
            )}
            {runnersUp.length > 0 && <RunnersUp entries={runnersUp} />}
          </div>

          <div className="invite-card on-light">
            <Heading level={3} type="display-3">
              Góp tài liệu, có điểm khi được duyệt
            </Heading>
            <ScoringRules />
            <Text as="p" display="block" className="rules-note">
              Bảng chỉ hiện người đã chọn tham gia.
            </Text>
            <UploadButton size="lg" className="invite-button h-12" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
