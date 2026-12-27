import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import { getPodium } from "@/lib/podium";
import type { LeaderboardEntry } from "@/lib/scoring";

export const emptyLeaderboardText =
  "Kỳ này chưa có ai trên bảng. Góp tài liệu và chọn hiện tên để có mặt ở đây.";

/** Bục ba người đầu, dùng ở trang chủ và trang bảng xếp hạng. */
export function Podium({
  entries,
  currentUserId,
}: {
  entries: LeaderboardEntry[];
  /** Có thì đánh dấu "Bạn" cho người này. */
  currentUserId?: string;
}) {
  return (
    <ol className="podium">
      {getPodium(entries).map(({ entry, step }) => (
        <li key={entry.userId}>
          <span className="podium-avatar">
            <UserAvatar {...entry} size={96} tone="inherit" isDecorative />
          </span>
          <span className="podium-name">
            {entry.nickname}
            {entry.userId === currentUserId && (
              <>
                {" "}
                <span className="you-tag">Bạn</span>
              </>
            )}
            <VisuallyHidden>, {schoolLabels[entry.school]}</VisuallyHidden>
          </span>
          <span className="podium-points">{entry.points} điểm</span>
          <span className={`podium-step podium-step-${step}`}>
            <span className="podium-label">Hạng</span>
            <span className="podium-rank">{entry.rank}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
