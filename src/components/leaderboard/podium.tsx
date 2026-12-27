import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import type { LeaderboardEntry } from "@/lib/scoring";

export const PODIUM_SIZE = 3;
/** Màn hình rộng đủ chỗ cho năm bục, xem `.podium-wide`. */
export const WIDE_PODIUM_SIZE = 5;

export const emptyLeaderboardText =
  "Kỳ này chưa có ai trên bảng. Góp tài liệu và chọn hiện tên để có mặt ở đây.";

/** Bục những người đầu, dùng ở trang chủ và trang bảng xếp hạng. */
export function Podium({
  entries,
  currentUserId,
  isWide = false,
}: {
  entries: LeaderboardEntry[];
  /** Có thì đánh dấu "Bạn" cho người này. */
  currentUserId?: string;
  /** Thêm hạng 4 và 5, CSS chỉ hiện khi màn hình rộng. */
  isWide?: boolean;
}) {
  return (
    <ol className={isWide ? "podium podium-wide" : "podium"}>
      {entries.slice(0, isWide ? WIDE_PODIUM_SIZE : PODIUM_SIZE).map((entry) => (
        <li key={entry.userId}>
          <span className="podium-avatar">
            <UserAvatar {...entry} size={72} tone="inherit" isDecorative />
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
          <span className="podium-step">
            <VisuallyHidden>Hạng </VisuallyHidden>
            <span className="podium-rank">{entry.rank}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
