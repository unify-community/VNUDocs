import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { emptyLeaderboardText, Podium } from "@/components/leaderboard/podium";
import { ScoringRules } from "@/components/leaderboard/scoring-rules";
import { CatSleep } from "@/components/illustrations/cats";
import { getShareStyle } from "@/components/leaderboard/share-style";
import { Reveal } from "@/components/motion/reveal";
import { UploadButton } from "@/components/site/upload-button";
import { SoftGradient } from "@/components/soft-gradient";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import type { LeaderboardEntry } from "@/lib/scoring";

function RunnersUp({
  entries,
  topPoints,
}: {
  entries: LeaderboardEntry[];
  topPoints: number;
}) {
  return (
    <ol className="runners">
      {entries.map((entry) => (
        <li key={entry.userId} style={getShareStyle(entry.points, topPoints)}>
          <span className="runner-rank">
            <VisuallyHidden>Hạng </VisuallyHidden>
            {entry.rank}
          </span>
          <UserAvatar {...entry} size={48} isDecorative />
          <span className="runner-name">
            {entry.nickname}
            <span className="runner-school">{schoolLabels[entry.school]}</span>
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
          <div className="home-actions">
            <Button
              variant="ghost"
              size="lg"
              label="Xem cả bảng xếp hạng"
              href="/leaderboard"
              className="more-link h-auto min-h-12 px-3.5 sm:px-6"
            />
          </div>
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
            {runnersUp.length > 0 && (
              <RunnersUp
                entries={runnersUp}
                topPoints={entries[0]?.points ?? 0}
              />
            )}
          </div>

          <div className="invite-card on-light">
            <Heading level={3} type="display-3">
              Góp tài liệu, có điểm khi được duyệt
            </Heading>
            <ScoringRules />
            <div className="invite-foot">
              <Text as="p" display="block" className="rules-note">
                Bảng chỉ hiện người đã chọn tham gia.
              </Text>
              <CatSleep className="invite-cat footer-cat-motion" />
            </div>
            <UploadButton size="lg" className="invite-button h-12" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
