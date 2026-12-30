import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import {
  ReportArt,
  ReviewArt,
  ShieldArt,
} from "@/components/illustrations/admin-art";
import { LeaderboardBanner } from "@/components/illustrations/banners";
import { CatPeek, CatSleep } from "@/components/illustrations/cats";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import {
  announcementCategoryLabels,
  describeAccountNotice,
  parseNoticeBody,
  TOP_RANKS,
  type AccountNotice,
  type AccountNoticeKind,
  type Announcement,
  type AnnouncementCategory,
  type NoticeMedia,
} from "@/lib/notices";
import { NoticeGallery } from "./notice-gallery";

export type NoticeTone = "sky" | "lilac" | "butter" | "blush" | "mint" | "dusk";

const categoryTones: Record<AnnouncementCategory, NoticeTone> = {
  news: "sky",
  update: "lilac",
  event: "butter",
  maintenance: "blush",
};
const kindTones: Record<AccountNoticeKind, NoticeTone> = {
  upvotes: "sky",
  approved: "mint",
  rejected: "blush",
  hidden: "blush",
  removed: "blush",
  rankEntered: "dusk",
  rankDropped: "lilac",
  sanction: "butter",
};

export interface NoticeView {
  id: string;
  label: string;
  title: string;
  date: string;
  tone: NoticeTone;
  body: string;
  link: { label: string; url: string } | null;
  /** Phần trên cùng. null khi thông báo chỉ có chữ. */
  cover:
    | { kind: "media"; items: NoticeMedia[] }
    | { kind: "art"; art: ReactNode }
    | null;
}

export function toAnnouncementView(
  item: Omit<Announcement, "publishedAt"> & { publishedAt: string },
): NoticeView {
  return {
    id: item.id,
    label: announcementCategoryLabels[item.category],
    title: stripSamplePrefix(item.title),
    date: item.publishedAt,
    tone: categoryTones[item.category],
    body: item.body,
    link:
      item.linkLabel === null || item.linkUrl === null
        ? null
        : { label: item.linkLabel, url: item.linkUrl },
    cover:
      item.media.length === 0 ? null : { kind: "media", items: item.media },
  };
}

/** Con số là thứ cần thấy đầu tiên, hình chỉ để nhận ra loại thông báo. */
function toArt(notice: AccountNotice): ReactNode {
  switch (notice.kind) {
    case "upvotes":
      return (
        <>
          <p className="notice-figure">
            <span className="notice-number">{notice.count}</span>
            người upvote
          </p>
          <CatPeek className="notice-cat" />
        </>
      );
    case "rankEntered":
      return (
        <>
          <p className="notice-figure">
            Hạng
            <span className="notice-number">{notice.rank}</span>
          </p>
          <LeaderboardBanner className="notice-trophy" />
        </>
      );
    case "rankDropped":
      return (
        <>
          <p className="notice-figure">
            Ngoài top
            <span className="notice-number">{TOP_RANKS}</span>
          </p>
          <CatSleep className="notice-cat" />
        </>
      );
    case "approved":
      return <ReviewArt />;
    case "sanction":
      return <ShieldArt />;
    default:
      return <ReportArt />;
  }
}

export function toAccountView(notice: AccountNotice): NoticeView {
  return {
    ...describeAccountNotice(notice),
    id: notice.id,
    date: notice.at,
    tone: kindTones[notice.kind],
    cover: { kind: "art", art: toArt(notice) },
  };
}

/** Một thông báo mở ra. Không có ảnh thì tiêu đề nằm trên mảng màu của loại tin. */
export function NoticeDetail({
  view: { label, title, date, tone, body, link, cover },
  onFollow,
}: {
  view: NoticeView;
  /** Chạy khi bấm nút, để đóng bảng trước khi sang trang khác. */
  onFollow?: () => void;
}) {
  const isExternal = link !== null && !link.url.startsWith("/");
  return (
    <article data-tone={tone} className="notice-detail">
      {cover?.kind === "media" && <NoticeGallery items={cover.items} />}
      {cover?.kind === "art" && (
        <div aria-hidden className="notice-cover notice-art">
          {cover.art}
        </div>
      )}
      <header
        className={
          cover === null ? "notice-head notice-head-plain" : "notice-head"
        }
      >
        <p className="notice-meta">
          <span className="notice-label">{label}</span>
          <time dateTime={date}>{formatDate(date)}</time>
        </p>
        <Heading level={3} type="display-3" className="notice-title">
          {title}
        </Heading>
      </header>
      <div className="notice-content">
        {parseNoticeBody(body).map((block, index) =>
          block.kind === "heading" ? (
            <Heading key={index} level={4}>
              {block.text}
            </Heading>
          ) : block.kind === "list" ? (
            <ul key={index}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{item}</li>
              ))}
            </ul>
          ) : (
            <Text key={index} as="p" display="block" className="notice-text">
              {block.text}
            </Text>
          ),
        )}
        {link !== null && (
          <Button
            variant="primary"
            size="lg"
            label={link.label}
            href={link.url}
            {...(isExternal && {
              target: "_blank",
              rel: "noopener noreferrer",
            })}
            onClick={onFollow}
            className="notice-link"
          />
        )}
      </div>
    </article>
  );
}
