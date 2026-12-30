import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import {
  APPROVED_DOCUMENT_POINTS,
  type LeaderboardEntry,
  type RankingReward,
} from "@/lib/scoring";
import { poke, pokeConfetti } from "@/components/motion/play-props";
import { PointCount } from "./point-count";

export const PODIUM_SIZE = 3;
/** Màn hình rộng đủ chỗ cho năm bục, xem `.podium-wide`. */
export const WIDE_PODIUM_SIZE = 5;

function Crown() {
  return (
    <svg aria-hidden viewBox="0 0 48 34" className="podium-crown">
      <path
        d="M4 8l10 9L24 3l10 14 10-9-4 22H8z"
        fill="var(--vnudocs-butter)"
        stroke="var(--vnudocs-butter-deep)"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="24" cy="21" r="3" fill="var(--vnudocs-coral)" />
    </svg>
  );
}

/** Vị trí từng sao nằm trong `.podium-stars` của home.css. */
const STAR_COUNT = 7;

function Stars() {
  return (
    <span aria-hidden className="podium-stars">
      {Array.from({ length: STAR_COUNT }, (_, index) => (
        <span key={index} />
      ))}
    </span>
  );
}

/** Kỳ chưa có ai: ba bục để trống, chờ người đầu tiên. */
export function EmptyPodium({ rewards }: { rewards: RankingReward[] }) {
  return (
    <div className="podium-empty">
      <div className="podium-empty-text">
        <Heading level={3} type="display-3">
          Bục đang chờ người đầu tiên
        </Heading>
        <Text as="p" display="block">
          Góp một tài liệu, được duyệt là có {APPROVED_DOCUMENT_POINTS} điểm.
          Nhớ bật hiện tên trong Cài đặt để lên bảng.
        </Text>
      </div>
      <ol aria-hidden className="podium">
        {Array.from({ length: PODIUM_SIZE }, (_, index) => {
          const rank = index + 1;
          const reward = rewards.find((item) => item.rank === rank);
          return (
            <li key={rank}>
              <span className="podium-avatar podium-slot">
                {rank === 1 && <Crown />}
              </span>
              <span className="podium-lid" />
              <span className="podium-step">
                <span className="podium-rank">{rank}</span>
                {reward && (
                  <span className="podium-reward">{reward.amount}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Bục những người đầu, dùng ở trang chủ và trang bảng xếp hạng. */
export function Podium({
  entries,
  rewards,
  currentUserId,
  isWide = false,
  renderAction,
}: {
  entries: LeaderboardEntry[];
  /** Thưởng của kỳ, ghi trên mặt bục. */
  rewards: RankingReward[];
  /** Có thì đánh dấu "Bạn" cho người này. */
  currentUserId?: string;
  /** Thêm hạng 4 và 5, CSS chỉ hiện khi màn hình rộng. */
  isWide?: boolean;
  /** Nút dưới điểm của từng người, chỉ quản trị viên có. */
  renderAction?: (entry: LeaderboardEntry) => ReactNode;
}) {
  return (
    <>
      <Stars />
      <ol className={isWide ? "podium podium-wide" : "podium"}>
        {entries
          .slice(0, isWide ? WIDE_PODIUM_SIZE : PODIUM_SIZE)
          .map((entry) => ({
            entry,
            reward: rewards.find(({ rank }) => rank === entry.rank),
          }))
          .map(({ entry, reward }) => (
            <li key={entry.userId}>
              {entry.rank === 1 && <span aria-hidden className="podium-rays" />}
              <span
                className="podium-avatar"
                {...(entry.rank === 1 ? pokeConfetti : poke)}
              >
                {entry.rank === 1 && <Crown />}
                <UserAvatar {...entry} size={72} tone="inherit" isDecorative />
                {entry.userId === currentUserId && (
                  <span className="you-tag">Bạn</span>
                )}
              </span>
              <span className="podium-name">
                {entry.nickname}
                <VisuallyHidden>, {schoolLabels[entry.school]}</VisuallyHidden>
              </span>
              <span className="podium-points">
                <PointCount points={entry.points} /> điểm
              </span>
              {renderAction?.(entry)}
              <span aria-hidden className="podium-lid" />
              <span className="podium-step">
                <VisuallyHidden>Hạng </VisuallyHidden>
                <span className="podium-rank">{entry.rank}</span>
                {reward && (
                  <span className="podium-reward">
                    <VisuallyHidden>, thưởng </VisuallyHidden>
                    {reward.amount}
                  </span>
                )}
              </span>
            </li>
          ))}
      </ol>
    </>
  );
}
