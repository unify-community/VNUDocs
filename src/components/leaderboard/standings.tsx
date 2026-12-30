"use client";

import { lazy, Suspense, type ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { useDialogTarget } from "@/components/admin/admin-dialog";
import type { DocumentOwner } from "@/components/admin/user-documents";
import { useShowMore } from "@/components/show-more";
import { UploadButton } from "@/components/site/upload-button";
import { SoftGradient } from "@/components/soft-gradient";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import {
  getRankingRewards,
  getRankingTermKey,
  getRankingTermLabel,
  LEADERBOARD_SIZE,
  type LeaderboardEntry,
  type RankingTerm,
} from "@/lib/scoring";
import { useOwnStanding, type OwnStanding } from "@/lib/session/own-standing";
import { useSession } from "@/lib/session/session-provider";
import { EmptyPodium, Podium, PODIUM_SIZE } from "./podium";
import { PointCount } from "./point-count";
import { RewardCard } from "./reward-card";
import { ScoringRules } from "./scoring-rules";
import { getShareStyle } from "./share-style";

// Chỉ quản trị viên cần, nên người khác không phải tải phần này.
const UserDocumentsDialog = lazy(
  () => import("@/components/admin/user-documents"),
);

/** Số người thấy ngay khi mở trang, tính cả ba người trên bục. */
const FIRST_PAGE_SIZE = 20;

function StandingCells({
  entry,
  isCurrentUser,
}: {
  entry: LeaderboardEntry | OwnStanding;
  isCurrentUser: boolean;
}) {
  return (
    <>
      <span className="standing-rank">
        {entry.rank === null ? (
          <>
            <VisuallyHidden>Chưa có hạng</VisuallyHidden>
            <span aria-hidden>??</span>
          </>
        ) : (
          <>
            <VisuallyHidden>Hạng </VisuallyHidden>
            {entry.rank}
          </>
        )}
      </span>
      <UserAvatar {...entry} size={48} isDecorative />
      <span className="standing-person">
        <span className="standing-name">
          {entry.nickname}
          {isCurrentUser && (
            <>
              {" "}
              <span className="you-tag">Bạn</span>
            </>
          )}
        </span>
        <span className="standing-school">{schoolLabels[entry.school]}</span>
      </span>
      <span className="standing-points">
        <strong>
          <PointCount points={entry.points} />
        </strong>{" "}
        điểm
      </span>
    </>
  );
}

/** Người đang xem còn thiếu bao nhiêu điểm để vượt người ngay trên. */
function NextStep({
  own,
  entries,
}: {
  own: OwnStanding;
  entries: LeaderboardEntry[];
}) {
  const next = entries.findLast(
    ({ userId, points }) => userId !== own.userId && points >= own.points,
  );
  if (next === undefined) return null;
  return (
    <Text as="p" display="block" className="next-step">
      Thêm {next.points - own.points + 1} điểm nữa là vượt hạng {next.rank}.
    </Text>
  );
}

function HiddenNotice() {
  return (
    <div className="standings-notice">
      <Text as="p" display="block">
        <strong>Tên bạn đang ẩn.</strong> Bật hiện tên thì điểm của bạn mới được
        xếp hạng.
      </Text>
      <Button size="lg" label="Mở Cài đặt" href="/settings" />
    </div>
  );
}

function RulesCard() {
  return (
    <section className="invite-card rules-card on-light">
      <Heading level={2} type="display-3">
        Cách tính điểm
      </Heading>
      <ScoringRules />
      <Text as="p" display="block" className="rules-note">
        Mỗi kỳ tính lại từ 0. Bằng điểm thì ai đạt trước đứng trên.
      </Text>
      <UploadButton size="lg" className="invite-button h-12" />
    </section>
  );
}

/** Bảng xếp hạng của một kỳ, chưa cần biết ai đang xem. */
export function Board({
  entries,
  own,
  term,
  renderAction,
}: {
  entries: LeaderboardEntry[];
  /** Hạng của người đang xem, null thì không có dòng riêng. */
  own: OwnStanding | null;
  term: RankingTerm;
  /** Nút của từng người, chỉ quản trị viên có. */
  renderAction?: (entry: LeaderboardEntry) => ReactNode;
}) {
  const rows = entries.slice(PODIUM_SIZE);
  const topPoints = entries[0]?.points ?? 0;
  const { limit, listRef, showMore } = useShowMore(
    FIRST_PAGE_SIZE - PODIUM_SIZE,
    LEADERBOARD_SIZE,
    getRankingTermKey(term),
  );
  const shownCount = Math.min(entries.length, PODIUM_SIZE + limit);
  const isOwnShown = entries
    .slice(0, shownCount)
    .some(({ userId }) => userId === own?.userId);

  return (
    <section aria-labelledby="bang-diem" className="rank-board on-dark">
      <SoftGradient layout="dusk" />
      <VisuallyHidden>
        <Heading level={2} id="bang-diem">
          Thứ hạng {getRankingTermLabel(term).toLowerCase()}
        </Heading>
        <span role="status">
          {getRankingTermLabel(term)} có {entries.length} người trên bảng
        </span>
      </VisuallyHidden>
      <div className="rank-stage">
        {entries.length === 0 ? (
          <EmptyPodium
            key={getRankingTermKey(term)}
            rewards={getRankingRewards(term)}
          />
        ) : (
          // Đổi kỳ thì các bục trồi lên lại.
          <Podium
            isWide
            key={getRankingTermKey(term)}
            entries={entries}
            rewards={getRankingRewards(term)}
            currentUserId={own?.userId}
            renderAction={renderAction}
          />
        )}
      </div>
      {rows.length > 0 && (
        <ol ref={listRef} start={PODIUM_SIZE + 1} className="standings">
          {rows.slice(0, limit).map((entry) => {
            const isCurrentUser = entry.userId === own?.userId;
            return (
              <li
                key={entry.userId}
                tabIndex={-1}
                data-current={isCurrentUser}
                style={getShareStyle(entry.points, topPoints)}
                className="standing"
              >
                <StandingCells entry={entry} isCurrentUser={isCurrentUser} />
                {renderAction?.(entry)}
              </li>
            );
          })}
        </ol>
      )}
      {rows.length > limit && (
        <div className="show-more">
          <Button
            size="lg"
            label={`Xem đủ ${entries.length} người`}
            variant="ghost"
            className="more-link px-6"
            onClick={showMore}
          />
        </div>
      )}
      {own !== null && !isOwnShown && (
        <div className="own-standing">
          <VisuallyHidden>Hạng của bạn</VisuallyHidden>
          <div data-current className="standing">
            <StandingCells entry={own} isCurrentUser />
          </div>
          <NextStep own={own} entries={entries} />
        </div>
      )}
      <Text as="p" display="block" className="participation">
        Tối đa {LEADERBOARD_SIZE} người đầu, chỉ gồm người đã chọn hiện tên và
        có điểm trong kỳ.
      </Text>
    </section>
  );
}

export function Standings({
  entries,
  term,
}: {
  entries: LeaderboardEntry[];
  term: RankingTerm;
}) {
  const { status, user, isAdmin } = useSession();
  const dialog = useDialogTarget<DocumentOwner>();
  const own = useOwnStanding(term, entries);
  const isHidden = status === "active" && user?.showOnLeaderboard === false;
  // Hồ sơ vừa sửa trong Cài đặt phải hiện ngay ở dòng của chính người đó.
  const shownEntries = entries.map((entry) =>
    entry.userId === user?.id
      ? {
          ...entry,
          nickname: user.nickname,
          avatarUrl: user.avatarUrl,
          school: user.school,
        }
      : entry,
  );
  const renderAction = ({ userId: id, nickname }: LeaderboardEntry) => (
    <Button
      size="lg"
      label="Tài liệu"
      aria-label={`Tài liệu của ${nickname}`}
      aria-haspopup="dialog"
      variant="ghost"
      className="more-link standing-action"
      onClick={() => dialog.open({ id, nickname })}
    />
  );
  return (
    <div className="standings-body">
      <div className="home-container">
        {isHidden && <HiddenNotice />}
        <div className="standings-grid">
          <Board
            entries={shownEntries}
            own={own}
            term={term}
            renderAction={isAdmin ? renderAction : undefined}
          />
          <div className="board-side">
            <RewardCard term={term} />
            <RulesCard />
          </div>
        </div>
      </div>
      {isAdmin && dialog.target !== null && (
        <Suspense>
          <UserDocumentsDialog
            owner={dialog.target}
            isOpen={dialog.isOpen}
            onClose={dialog.close}
          />
        </Suspense>
      )}
    </div>
  );
}
