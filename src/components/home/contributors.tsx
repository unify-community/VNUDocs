import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { UploadButton } from "@/components/site/upload-button";
import { SoftGradient } from "@/components/soft-gradient";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import { getPodium } from "@/lib/podium";
import type { LeaderboardEntry } from "@/lib/scoring";

export function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ol className="podium">
      {getPodium(entries).map(({ entry, step }) => (
        <li key={entry.userId}>
          <VisuallyHidden>
            Hạng {entry.rank}, {schoolLabels[entry.school]}
          </VisuallyHidden>
          <span className="podium-avatar">
            <UserAvatar {...entry} size={96} tone="inherit" isDecorative />
          </span>
          <span className="podium-name">{entry.nickname}</span>
          <span className={`podium-step podium-step-${step}`}>
            <span className="podium-points">{entry.points}</span>
            <span>điểm</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function RunnersUp({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <ol className="runners">
      {entries.map((entry) => (
        <li key={entry.userId}>
          <VisuallyHidden>Hạng</VisuallyHidden>
          <span className="runner-rank">{entry.rank}</span>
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
      <SoftGradient layout="dusk" />
      <div className="home-container contributors-grid">
        <div>
          <Heading level={2} type="display-2">
            Ai góp nhiều nhất kỳ này?
          </Heading>
          <Text as="p" display="block" type="large" className="mt-2.5">
            {caption}
          </Text>
          <Link
            href="/leaderboard"
            type="inherit"
            color="inherit"
            hasUnderline
            className="home-link mt-2"
          >
            Xem cả bảng xếp hạng
          </Link>
          {entries.length === 0 ? (
            <Text as="p" display="block" type="large" className="podium-empty">
              Kỳ này chưa có ai trên bục. Người có tài liệu được duyệt đầu tiên
              sẽ đứng ở đây.
            </Text>
          ) : (
            <Podium entries={entries} />
          )}
        </div>
        <div>
          {runnersUp.length > 0 && <RunnersUp entries={runnersUp} />}
          <div className="invite-card on-light">
            <Heading level={3} type="display-3">
              Góp một tài liệu, lên bảng ngay kỳ này
            </Heading>
            <Text as="p" display="block" type="large" className="mt-3 mb-6">
              Tài liệu được duyệt cộng 10 điểm. Mỗi upvote cộng 1, mỗi downvote
              trừ 1.
            </Text>
            <UploadButton size="lg" className="h-14 px-7 text-lg" />
          </div>
        </div>
      </div>
    </section>
  );
}
