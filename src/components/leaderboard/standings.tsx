"use client";

import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { useShowMore } from "@/components/show-more";
import { UploadButton } from "@/components/site/upload-button";
import { UserAvatar } from "@/components/user-avatar";
import { schoolLabels } from "@/lib/labels";
import {
  getRankingTermKey,
  getRankingTermLabel,
  type LeaderboardEntry,
  type RankingTerm,
} from "@/lib/scoring";
import { useSession } from "@/lib/session/session-provider";
import { emptyLeaderboardText, Podium } from "./podium";
import { ScoringRules } from "./scoring-rules";

const PODIUM_SIZE = 3;
const PAGE_SIZE = 50;

/** Phần trên nền tím: bục, hoặc lời mời khi kỳ chưa có ai. */
export function LeaderboardTop({ entries }: { entries: LeaderboardEntry[] }) {
  const { user } = useSession();
  return entries.length === 0 ? (
    <Text as="p" display="block" type="large" className="top-empty">
      {emptyLeaderboardText}
    </Text>
  ) : (
    <Podium entries={entries} currentUserId={user?.id} />
  );
}

function Participation() {
  return (
    <Text as="p" display="block" className="participation">
      Bảng chỉ hiện người đã chọn tham gia và có điểm trong kỳ.
    </Text>
  );
}

function RulesCard({ hasParticipation }: { hasParticipation: boolean }) {
  return (
    <section className="invite-card rules-card on-light">
      <div>
        <Heading level={2} type="display-3">
          Cách tính điểm
        </Heading>
        <ScoringRules />
      </div>
      <div>
        <Text as="p" display="block" className="rules-note">
          Mỗi kỳ tính lại từ 0, thấp nhất là 0 điểm.
        </Text>
        {hasParticipation && <Participation />}
        <UploadButton size="lg" className="invite-button h-14 text-lg" />
      </div>
    </section>
  );
}

/** Từ người thứ 4 trở đi và thẻ cách tính điểm. */
export function Standings({
  entries,
  term,
}: {
  entries: LeaderboardEntry[];
  term: RankingTerm;
}) {
  const { status, user } = useSession();
  const { limit, listRef, showMore } = useShowMore(
    PAGE_SIZE - PODIUM_SIZE,
    PAGE_SIZE,
    getRankingTermKey(term),
  );
  const rows = entries.slice(PODIUM_SIZE);
  const isHidden = status === "active" && user?.showOnLeaderboard === false;

  return (
    <div className="standings-body">
      <div className="home-container">
        <VisuallyHidden>
          <span role="status">
            {getRankingTermLabel(term)} có {entries.length} người trên bảng
          </span>
        </VisuallyHidden>
        {isHidden && (
          <Text as="p" display="block" className="standings-notice">
            Bạn chưa chọn hiện tên nên không có trên bảng.{" "}
            <Link
              href="/settings"
              type="inherit"
              color="inherit"
              hasUnderline
              className="home-link"
            >
              Chọn trong cài đặt
            </Link>
          </Text>
        )}
        <div className="standings-grid" data-compact={rows.length === 0}>
          {rows.length > 0 && (
            <section className="folder-panel standings-panel">
              <VisuallyHidden>
                <Heading level={2}>Từ người thứ 4</Heading>
              </VisuallyHidden>
              <ol ref={listRef} className="standings">
                {rows.slice(0, limit).map((entry) => {
                  const isCurrentUser = entry.userId === user?.id;
                  return (
                    <li
                      key={entry.userId}
                      tabIndex={-1}
                      data-current={isCurrentUser}
                      className="standing"
                    >
                      <span className="standing-rank">
                        <VisuallyHidden>Hạng </VisuallyHidden>
                        {entry.rank}
                      </span>
                      <UserAvatar {...entry} size={48} isDecorative />
                      <span className="standing-name">
                        {entry.nickname}
                        {isCurrentUser && (
                          <>
                            {" "}
                            <span className="you-tag">Bạn</span>
                          </>
                        )}
                      </span>
                      <span className="standing-school">
                        {schoolLabels[entry.school]}
                      </span>
                      <span className="standing-points">
                        {entry.points} điểm
                      </span>
                    </li>
                  );
                })}
              </ol>
              {rows.length > limit && (
                <div className="show-more">
                  <Button
                    size="lg"
                    label={`Xem thêm ${Math.min(PAGE_SIZE, rows.length - limit)} người`}
                    className="px-5"
                    onClick={showMore}
                  />
                </div>
              )}
              <Participation />
            </section>
          )}
          <RulesCard hasParticipation={rows.length === 0} />
        </div>
      </div>
    </div>
  );
}
