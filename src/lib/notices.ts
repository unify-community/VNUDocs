import { formatDate } from "./format";
import { APPROVED_DOCUMENT_POINTS } from "./scoring";
import type { IsoDateTime } from "./types";

/** Thông báo của web, quản trị viên viết cho mọi người. */
export const announcementCategories = [
  "news",
  "update",
  "event",
  "maintenance",
] as const;
export type AnnouncementCategory = (typeof announcementCategories)[number];
export const announcementCategoryLabels: Record<AnnouncementCategory, string> =
  {
    news: "Tin mới",
    update: "Cập nhật",
    event: "Sự kiện",
    maintenance: "Bảo trì",
  };

export type MediaKind = "image" | "video";
export interface NoticeMedia {
  id: string;
  kind: MediaKind;
  url: string;
  /** Lời mô tả cho người dùng trình đọc màn hình. */
  alt: string;
}

export interface Announcement {
  id: string;
  title: string;
  /** Chữ thường, xem `parseNoticeBody`. */
  body: string;
  category: AnnouncementCategory;
  /** Trống khi thông báo chỉ có chữ. Có video thì chỉ có đúng một mục. */
  media: NoticeMedia[];
  linkLabel: string | null;
  linkUrl: string | null;
  isPinned: boolean;
  publishedAt: IsoDateTime;
}

/** Bản quản trị viên thấy: gồm cả bản nháp, bản hẹn giờ và bản đã hết hạn. */
export interface AdminAnnouncement extends Omit<Announcement, "publishedAt"> {
  /** null là bản nháp. */
  publishedAt: IsoDateTime | null;
  expiresAt: IsoDateTime | null;
  updatedAt: IsoDateTime;
}

export type AnnouncementState = "draft" | "scheduled" | "live" | "expired";
export const announcementStateLabels: Record<AnnouncementState, string> = {
  draft: "Bản nháp",
  scheduled: "Hẹn giờ",
  live: "Đang hiện",
  expired: "Hết hạn",
};

export function getAnnouncementState(
  {
    publishedAt,
    expiresAt,
  }: Pick<AdminAnnouncement, "publishedAt" | "expiresAt">,
  now: IsoDateTime,
): AnnouncementState {
  if (publishedAt === null) return "draft";
  const time = Date.parse(now);
  if (expiresAt !== null && Date.parse(expiresAt) <= time) return "expired";
  return Date.parse(publishedAt) > time ? "scheduled" : "live";
}

/** Ghim đứng trước, rồi tới bản mới đăng. */
export const compareAnnouncements = (
  a: Pick<Announcement, "isPinned" | "publishedAt">,
  b: Pick<Announcement, "isPinned" | "publishedAt">,
) =>
  Number(b.isPinned) - Number(a.isPinned) ||
  Date.parse(b.publishedAt) - Date.parse(a.publishedAt);

export const TITLE_MAX = 120;
export const BODY_MAX = 4000;
export const MEDIA_ALT_MAX = 200;
export const MAX_IMAGES = 8;
export const IMAGE_MAX_BYTES = 5_000_000;
export const VIDEO_MAX_BYTES = 50_000_000;

/** Nhiều ảnh hoặc một video, không trộn hai loại. */
export const isValidMediaSet = (kinds: readonly MediaKind[]) =>
  kinds.includes("video") ? kinds.length === 1 : kinds.length <= MAX_IMAGES;
export const LINK_LABEL_MAX = 30;
export const LINK_URL_MAX = 500;

/** Trang trong web viết "/courses", trang ngoài phải là https. */
export function isNoticeLink(value: string): boolean {
  if (/[\s\\]/.test(value)) return false;
  if (value.startsWith("/")) return !value.startsWith("//");
  return (
    /^https:\/\//i.test(value) &&
    URL.canParse(value) &&
    new URL(value).username === ""
  );
}

export type NoticeBlock =
  | { kind: "heading"; text: string }
  | { kind: "paragraph"; text: string }
  | { kind: "list"; items: string[] };

/**
 * Đổi chữ quản trị viên gõ thành các khối. Dòng "## " là tiêu đề nhỏ, dòng "- "
 * là gạch đầu dòng, còn lại là đoạn văn. Không nhận HTML.
 */
export function parseNoticeBody(body: string): NoticeBlock[] {
  const blocks: NoticeBlock[] = [];
  let isOpen = false;
  for (const line of body.split(/\r?\n/)) {
    const text = line.trim();
    const last = blocks.at(-1);
    if (text === "") {
      isOpen = false;
    } else if (/^##\s+/.test(text)) {
      blocks.push({ kind: "heading", text: text.replace(/^##\s+/, "") });
      isOpen = false;
    } else if (/^[-*]\s+/.test(text)) {
      const item = text.replace(/^[-*]\s+/, "");
      if (isOpen && last?.kind === "list") last.items.push(item);
      else blocks.push({ kind: "list", items: [item] });
      isOpen = true;
    } else if (isOpen && last?.kind === "paragraph") {
      last.text += `\n${text}`;
    } else {
      blocks.push({ kind: "paragraph", text });
      isOpen = true;
    }
  }
  return blocks;
}

/** Thông báo của riêng một tài khoản, máy chủ gộp sẵn theo từng tài liệu. */
export type AccountNotice = { id: string; at: IsoDateTime } & (
  | { kind: "upvotes"; documentId: string; title: string; count: number }
  | { kind: "approved"; documentId: string; title: string }
  | { kind: "rejected"; documentId: string; title: string; reason: string }
  | { kind: "hidden"; documentId: string; title: string; reason: string }
  | { kind: "removed"; documentId: string; title: string }
  | { kind: "rankEntered"; rank: number; term: string }
  | { kind: "rankDropped"; term: string }
  | {
      kind: "sanction";
      level: "warning" | "temporary" | "permanent" | "lifted";
      reason: string;
      unlockAt: IsoDateTime | null;
    }
);
export type AccountNoticeKind = AccountNotice["kind"];

export interface AccountNotices {
  /** Mốc mới nhất người này đã xem, null khi chưa mở lần nào. */
  seenAt: IsoDateTime | null;
  items: AccountNotice[];
}

/** Bảng xếp hạng báo khi lên hoặc rời nhóm này. */
export const TOP_RANKS = 5;

/** So nhóm đầu của hai lần kiểm tra trong cùng một kỳ. */
export function diffTopRanks(
  previous: readonly string[],
  current: readonly { userId: string; rank: number }[],
) {
  const before = new Set(previous);
  const now = new Set(current.map(({ userId }) => userId));
  return {
    entered: current.filter(({ userId }) => !before.has(userId)),
    left: previous.filter((userId) => !now.has(userId)),
  };
}

/** Chữ của một thông báo tài khoản, dùng cho cả danh sách và phần chi tiết. */
export interface NoticeCopy {
  label: string;
  title: string;
  body: string;
  link: { label: string; url: string } | null;
}

const quote = (title: string) => `"${title.replace(/^\[Mẫu\]\s*/, "")}"`;
const toTermLabel = (term: string) => {
  const [year, half] = term.split("-");
  return `kỳ ${half === "1" ? "tháng 1 đến tháng 6" : "tháng 7 đến tháng 12"} năm ${year}`;
};

export function describeAccountNotice(notice: AccountNotice): NoticeCopy {
  switch (notice.kind) {
    case "upvotes":
      return {
        label: "Upvote",
        title: `${notice.count} người đã upvote ${quote(notice.title)}`,
        body: "Số này tự cộng dồn khi có thêm người upvote, nên mỗi tài liệu chỉ có một thông báo.",
        link: {
          label: "Xem tài liệu",
          url: `/documents/${notice.documentId}`,
        },
      };
    case "approved":
      return {
        label: "Duyệt bài",
        title: `${quote(notice.title)} đã được duyệt`,
        body: `Tài liệu đã hiện công khai và bạn được cộng ${APPROVED_DOCUMENT_POINTS} điểm đóng góp. Cảm ơn bạn đã chia sẻ.`,
        link: {
          label: "Xem tài liệu",
          url: `/documents/${notice.documentId}`,
        },
      };
    case "rejected":
      return {
        label: "Duyệt bài",
        title: `${quote(notice.title)} chưa được duyệt`,
        body: `## Lý do\n${notice.reason || "Quản trị viên chưa ghi lý do."}\n\nBạn sửa lại rồi gửi duyệt lần nữa trong Tủ tài liệu.`,
        link: { label: "Mở Tủ tài liệu", url: "/library" },
      };
    case "hidden":
      return {
        label: "Kiểm duyệt",
        title: `${quote(notice.title)} đang bị tạm ẩn`,
        body: `## Lý do\n${notice.reason || "Tài liệu đang được kiểm tra."}\n\nTrong lúc tạm ẩn, người khác không xem và không tải được tài liệu này.`,
        link: { label: "Mở Tủ tài liệu", url: "/library" },
      };
    case "removed":
      return {
        label: "Kiểm duyệt",
        title: `${quote(notice.title)} đã bị gỡ`,
        body: "Quản trị viên đã gỡ tài liệu này khỏi VNUDocs, điểm của tài liệu cũng không còn được tính.",
        link: { label: "Mở Tủ tài liệu", url: "/library" },
      };
    case "rankEntered":
      return {
        label: "Bảng xếp hạng",
        title: `Bạn đã vào top ${TOP_RANKS}, đứng hạng ${notice.rank}`,
        body: `Đây là hạng của bạn lúc vào top ${TOP_RANKS} trong ${toTermLabel(notice.term)}. Hạng còn thay đổi tới hết kỳ.`,
        link: { label: "Xem bảng xếp hạng", url: "/leaderboard" },
      };
    case "rankDropped":
      return {
        label: "Bảng xếp hạng",
        title: `Bạn vừa rời top ${TOP_RANKS}`,
        body: `Có người vượt lên trong ${toTermLabel(notice.term)}. Thêm một tài liệu được duyệt là thêm ${APPROVED_DOCUMENT_POINTS} điểm.`,
        link: { label: "Xem bảng xếp hạng", url: "/leaderboard" },
      };
    case "sanction":
      return describeSanction(notice);
  }
}

function describeSanction({
  level,
  reason,
  unlockAt,
}: Extract<AccountNotice, { kind: "sanction" }>): NoticeCopy {
  const why = `## Lý do\n${reason || "Quản trị viên chưa ghi lý do."}`;
  const copy = { label: "Tài khoản", link: null };
  switch (level) {
    case "warning":
      return {
        ...copy,
        title: "Tài khoản của bạn bị cảnh cáo",
        body: `${why}\n\nBạn vẫn dùng VNUDocs bình thường. Tái phạm thì tài khoản có thể bị khóa.`,
      };
    case "temporary":
      return {
        ...copy,
        title:
          unlockAt === null
            ? "Tài khoản của bạn bị khóa tạm"
            : `Tài khoản của bạn bị khóa tới ${formatDate(unlockAt)}`,
        body: `${why}\n\nTrong thời gian này bạn vẫn tìm, xem và tải tài liệu, nhưng chưa đóng góp được.`,
      };
    case "permanent":
      return {
        ...copy,
        title: "Tài khoản của bạn bị khóa vĩnh viễn",
        body: `${why}\n\nBạn vẫn tìm, xem và tải tài liệu, nhưng không đóng góp được nữa.`,
      };
    case "lifted":
      return {
        ...copy,
        title: "Tài khoản của bạn đã hoạt động lại bình thường",
        body: "Quản trị viên đã gỡ cảnh cáo hoặc mở khóa. Bạn đóng góp được như trước.",
      };
  }
}

/** Ô ngày giờ dùng giờ Việt Nam, viết "2027-06-20T09:00". */
export const toVietnamInput = (value: IsoDateTime | null) =>
  value === null
    ? ""
    : new Date(Date.parse(value) + 7 * 3_600_000).toISOString().slice(0, 16);
export const fromVietnamInput = (value: string): IsoDateTime =>
  new Date(`${value.slice(0, 16)}:00+07:00`).toISOString();

/** Mục trong biểu mẫu. `file` là null khi mục đã nằm trên máy chủ. */
export interface DraftMedia extends NoticeMedia {
  file: Blob | null;
}
export interface AnnouncementDraft {
  title: string;
  body: string;
  category: AnnouncementCategory;
  isPinned: boolean;
  linkLabel: string;
  linkUrl: string;
  media: DraftMedia[];
  timing: "live" | "scheduled" | "draft";
  publishAt: string;
  expiresAt: string;
}
export const announcementFields = [
  "title",
  "body",
  "linkLabel",
  "linkUrl",
  "publishAt",
  "expiresAt",
] as const;
export type AnnouncementField = (typeof announcementFields)[number];

export function toAnnouncementDraft(
  item: AdminAnnouncement | null,
  now: IsoDateTime,
): AnnouncementDraft {
  const state = item === null ? null : getAnnouncementState(item, now);
  return {
    title: item?.title ?? "",
    body: item?.body ?? "",
    category: item?.category ?? "news",
    isPinned: item?.isPinned ?? false,
    linkLabel: item?.linkLabel ?? "",
    linkUrl: item?.linkUrl ?? "",
    media: item?.media.map((media) => ({ ...media, file: null })) ?? [],
    timing: state === "draft" || state === "scheduled" ? state : "live",
    publishAt:
      state === "scheduled" ? toVietnamInput(item?.publishedAt ?? null) : "",
    expiresAt: toVietnamInput(item?.expiresAt ?? null),
  };
}

export function getAnnouncementErrors(
  draft: AnnouncementDraft,
  now: IsoDateTime,
): Partial<Record<AnnouncementField, string>> {
  const errors: Partial<Record<AnnouncementField, string>> = {};
  const title = draft.title.trim();
  const body = draft.body.trim();
  const linkLabel = draft.linkLabel.trim();
  const linkUrl = draft.linkUrl.trim();
  if (title === "") errors.title = "Nhập tiêu đề.";
  else if (title.length > TITLE_MAX)
    errors.title = `Tiêu đề dài nhất ${TITLE_MAX} ký tự.`;
  if (body === "") errors.body = "Nhập nội dung.";
  else if (body.length > BODY_MAX)
    errors.body = `Nội dung dài nhất ${BODY_MAX} ký tự.`;
  if (linkUrl !== "" && linkLabel === "")
    errors.linkLabel = "Nhập chữ trên nút.";
  else if (linkLabel.length > LINK_LABEL_MAX)
    errors.linkLabel = `Chữ trên nút dài nhất ${LINK_LABEL_MAX} ký tự.`;
  if (linkLabel !== "" && linkUrl === "") errors.linkUrl = "Nhập địa chỉ.";
  else if (
    linkUrl !== "" &&
    (linkUrl.length > LINK_URL_MAX || !isNoticeLink(linkUrl))
  )
    errors.linkUrl = "Viết dạng /courses hoặc https://...";
  const time = Date.parse(now);
  const start =
    draft.timing === "scheduled" && draft.publishAt !== ""
      ? Date.parse(fromVietnamInput(draft.publishAt))
      : null;
  if (draft.timing === "scheduled") {
    if (start === null) errors.publishAt = "Chọn ngày giờ đăng.";
    else if (start <= time) errors.publishAt = "Chọn một giờ trong tương lai.";
  }
  if (
    draft.expiresAt !== "" &&
    Date.parse(fromVietnamInput(draft.expiresAt)) <= (start ?? time)
  )
    errors.expiresAt = "Giờ ngừng hiện phải sau giờ đăng.";
  return errors;
}

/** Phần gửi lên máy chủ, trừ ảnh và video. Bản đang hiện giữ nguyên giờ đăng cũ. */
export function toAnnouncementInput(
  draft: AnnouncementDraft,
  current: Pick<AdminAnnouncement, "publishedAt"> | null,
  now: IsoDateTime,
) {
  const published = current?.publishedAt ?? null;
  const isOut = published !== null && Date.parse(published) <= Date.parse(now);
  const label = draft.linkLabel.trim();
  return {
    title: draft.title.trim(),
    body: draft.body.trim(),
    category: draft.category,
    isPinned: draft.isPinned,
    link: label === "" ? null : { label, url: draft.linkUrl.trim() },
    publishedAt:
      draft.timing === "draft"
        ? null
        : draft.timing === "scheduled"
          ? fromVietnamInput(draft.publishAt)
          : isOut
            ? published
            : ("now" as const),
    expiresAt:
      draft.expiresAt === "" ? null : fromVietnamInput(draft.expiresAt),
  };
}
export type AnnouncementRequest = ReturnType<typeof toAnnouncementInput>;
