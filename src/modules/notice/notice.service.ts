import type { StoredMedia } from "@/db/schema";
import {
  copyObjectAndCheck,
  inlineMedia,
  putObject,
  remove,
} from "@/lib/server/storage";
import { Failure } from "@/lib/server/http";
import { rate } from "@/lib/server/rate-limit";
import {
  readTicket,
  signTicket,
  toMediaMeta,
} from "@/lib/server/upload-ticket";
import {
  isValidMediaSet,
  type AccountNotice,
  type AccountNotices,
  type AdminAnnouncement,
  type Announcement,
  type MediaKind,
} from "@/lib/notices";
import { member } from "@/modules/user/user.service";
import * as repo from "./notice.repository";
import {
  announcementSchema,
  mediaUploadSchema,
  seenSchema,
  type AnnouncementInput,
} from "./notice.schema";

/**
 * Ảnh và video của thông báo có trần riêng, nằm trong phần R2 còn trống phía
 * trên trần của tài liệu, nên không lấn chỗ của tài liệu.
 */
const MEDIA_LIMIT = 500_000_000;
const ACCOUNT_LIMIT = 50;

type Row = Awaited<ReturnType<typeof repo.listLiveAnnouncements>>[number];
type AdminRow = Awaited<ReturnType<typeof repo.listAllAnnouncements>>[number];

const toKind = (key: string): MediaKind =>
  toMediaMeta(key).mime.startsWith("video/") ? "video" : "image";

/** Khóa trong kho dừng lại ở đây, ngoài chỉ thấy địa chỉ của web. */
const toView = ({ media, ...row }: Row) => ({
  ...row,
  media: media.map(({ id, key, alt }) => ({
    id,
    kind: toKind(key),
    alt,
    url: `/api/announcements/${row.id}/media/${id}`,
  })),
});
const toAdminView = ({
  expiresAt,
  updatedAt,
  ...row
}: AdminRow): AdminAnnouncement => ({
  ...toView(row),
  publishedAt: row.publishedAt?.toISOString() ?? null,
  expiresAt: expiresAt?.toISOString() ?? null,
  updatedAt: updatedAt.toISOString(),
});

export async function announcementList(): Promise<Announcement[]> {
  return (await repo.listLiveAnnouncements()).flatMap((row) =>
    row.publishedAt === null
      ? []
      : [{ ...toView(row), publishedAt: row.publishedAt.toISOString() }],
  );
}

/** Tệp của bản chưa đăng chỉ quản trị viên xem được. */
export async function announcementMedia(
  req: Request,
  id: string,
  mediaId: string,
) {
  const row = await repo.findAnnouncementMedia(id);
  if (!row?.isLive) await member(req, "admin");
  const item = row?.media.find((media) => media.id === mediaId);
  if (!item) throw new Failure(404, "ANNOUNCEMENT");
  return inlineMedia(item.key, toMediaMeta(item.key).mime);
}

export async function adminAnnouncements(req: Request) {
  await member(req, "admin");
  return (await repo.listAllAnnouncements()).map(toAdminView);
}

const toSourceKey = (userId: string, token: string) =>
  `tmp/announcement/${userId}/${token}`;

async function assertMediaRoom(sizeBytes: number) {
  if ((await repo.getAnnouncementMediaBytes()) + sizeBytes > MEDIA_LIMIT)
    throw new Failure(507, "ANNOUNCEMENT_STORAGE_FULL");
}

export async function beginAnnouncementMedia(req: Request) {
  const { id: userId } = await member(req, "admin");
  const { filename, sizeBytes } = mediaUploadSchema.parse(await req.json());
  await rate("announcement-media", userId, 60);
  await assertMediaRoom(sizeBytes);
  const token = crypto.randomUUID();
  const meta = toMediaMeta(filename);
  return {
    url: await putObject(toSourceKey(userId, token), meta.mime, sizeBytes),
    mime: meta.mime,
    ticket: signTicket("announcement", { userId, token, ...meta, sizeBytes }),
  };
}

const drop = (items: readonly Pick<StoredMedia, "key">[]) =>
  Promise.allSettled(items.map(({ key }) => remove(key)));

type MediaInput = AnnouncementInput["media"];

/**
 * Chép các tệp vừa tải sang chỗ chính thức sau khi đã kiểm tra nội dung. Hỏng
 * một tệp thì bỏ hết, không để lại tệp không thuộc thông báo nào.
 */
async function takeNewMedia(userId: string, input: MediaInput) {
  const tickets = input.flatMap((item) =>
    "ticket" in item
      ? [{ ...readTicket("announcement", item.ticket, userId), alt: item.alt }]
      : [],
  );
  await assertMediaRoom(
    tickets.reduce((sum, { sizeBytes }) => sum + sizeBytes, 0),
  );
  const taken = new Map<string, StoredMedia>();
  try {
    // Lần lượt từng tệp, vì mỗi tệp được đọc trọn vào bộ nhớ để kiểm tra.
    for (const { token, ext, format, sizeBytes, alt } of tickets) {
      const id = crypto.randomUUID();
      const key = `announcements/${id}.${ext}`;
      taken.set(token, { id, key, bytes: sizeBytes, alt });
      await copyObjectAndCheck(
        toSourceKey(userId, token),
        key,
        sizeBytes,
        format,
      );
    }
  } catch (error) {
    await drop([...taken.values()]);
    throw error;
  } finally {
    await drop(
      tickets.map(({ token }) => ({ key: toSourceKey(userId, token) })),
    );
  }
  return [...taken.values()];
}

/** Ghép tệp giữ lại và tệp mới theo đúng thứ tự người viết đã xếp. */
function arrangeMedia(
  input: MediaInput,
  current: readonly StoredMedia[],
  added: readonly StoredMedia[],
) {
  const queue = [...added];
  const media = input.map((item) => {
    // Một vé gửi hai lần chỉ lấy được một tệp, nên hàng đợi có thể đã hết.
    const kept =
      "ticket" in item
        ? queue.shift()
        : current.find(({ id }) => id === item.id);
    if (!kept) throw new Failure(400, "INVALID_INPUT");
    return { ...kept, alt: item.alt };
  });
  if (
    new Set(media.map(({ id }) => id)).size !== media.length ||
    !isValidMediaSet(media.map(({ key }) => toKind(key)))
  )
    throw new Failure(400, "INVALID_INPUT");
  return {
    media,
    mediaBytes: media.reduce((sum, { bytes }) => sum + bytes, 0),
  };
}

const toValues = ({
  link,
  publishedAt,
  expiresAt,
  title,
  body,
  category,
  isPinned,
}: AnnouncementInput) => ({
  title,
  body,
  category,
  isPinned,
  linkLabel: link?.label ?? null,
  linkUrl: link?.url ?? null,
  publishedAt:
    publishedAt === null
      ? null
      : publishedAt === "now"
        ? new Date()
        : new Date(publishedAt),
  expiresAt: expiresAt === null ? null : new Date(expiresAt),
});

export async function createAnnouncement(req: Request) {
  const { id: authorId } = await member(req, "admin");
  await rate("announcement", authorId, 30);
  const input = announcementSchema.parse(await req.json());
  const added = await takeNewMedia(authorId, input.media);
  try {
    return toAdminView(
      await repo.insertAnnouncement({
        ...toValues(input),
        ...arrangeMedia(input.media, [], added),
        authorId,
      }),
    );
  } catch (error) {
    await drop(added);
    throw error;
  }
}

export async function editAnnouncement(req: Request, id: string) {
  const { id: userId } = await member(req, "admin");
  await rate("announcement", userId, 30);
  const input = announcementSchema.parse(await req.json());
  const added = await takeNewMedia(userId, input.media);
  try {
    const saved = await repo.updateAnnouncement(
      id,
      toValues(input),
      (current) => arrangeMedia(input.media, current, added),
    );
    if (saved === null) throw new Failure(404, "ANNOUNCEMENT");
    const kept = new Set(saved.row.media.map(({ key }) => key));
    await drop(saved.previousMedia.filter(({ key }) => !kept.has(key)));
    return toAdminView(saved.row);
  } catch (error) {
    await drop(added);
    throw error;
  }
}

export async function removeAnnouncement(req: Request, id: string) {
  await member(req, "admin");
  const row = await repo.deleteAnnouncement(id);
  if (!row) throw new Failure(404, "ANNOUNCEMENT");
  await drop(row.media);
}

type Kind = AccountNotice["kind"];
const toId = (kind: Kind, id: string) => `${kind}:${id}`;

/** Gộp mọi loại thành một danh sách, mới nhất đứng trước. */
export function toAccountNotices({
  upvotes,
  documents,
  ranks,
  sanctions,
}: repo.AccountNoticeRows): AccountNotice[] {
  const items: AccountNotice[] = upvotes.map(({ at, ...row }) => ({
    id: toId("upvotes", row.documentId),
    kind: "upvotes",
    at: at.toISOString(),
    ...row,
  }));
  for (const row of documents) {
    const { documentId, title } = row;
    const add = <K extends "approved" | "rejected" | "hidden" | "removed">(
      kind: K,
      at: Date | null,
      rest: object = {},
    ) => {
      if (at !== null)
        items.push({
          id: toId(kind, documentId),
          kind,
          at: at.toISOString(),
          documentId,
          title,
          ...rest,
        } as AccountNotice);
    };
    if (row.status === "published") add("approved", row.approvedAt);
    if (row.status === "rejected")
      add("rejected", row.rejectedAt, { reason: row.rejectionReason ?? "" });
    if (row.status === "hidden")
      add("hidden", row.hiddenAt, { reason: row.hiddenReason ?? "" });
    if (row.status === "removed") add("removed", row.removedAt);
  }
  for (const { id, kind, term, rank, createdAt } of ranks) {
    const at = createdAt.toISOString();
    if (kind === "entered" && rank !== null)
      items.push({
        id: toId("rankEntered", id),
        kind: "rankEntered",
        at,
        rank,
        term,
      });
    if (kind === "dropped")
      items.push({
        id: toId("rankDropped", id),
        kind: "rankDropped",
        at,
        term,
      });
  }
  for (const { id, level, reason, unlockAt, createdAt } of sanctions)
    items.push({
      id: toId("sanction", id),
      kind: "sanction",
      at: createdAt.toISOString(),
      level,
      reason,
      unlockAt: unlockAt?.toISOString() ?? null,
    });
  return items
    .toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, ACCOUNT_LIMIT);
}

/** Tài khoản đang bị khóa vẫn đọc được, vì lý do khóa nằm ở đây. */
export async function accountNotices(req: Request): Promise<AccountNotices> {
  const { id } = await member(req, "reader");
  await rate("notices", id, 60);
  const rows = await repo.readAccountNotices(id);
  return {
    seenAt: rows.seenAt?.toISOString() ?? null,
    items: toAccountNotices(rows),
  };
}

export async function seeAccountNotices(req: Request) {
  const { id } = await member(req, "reader");
  await rate("notices-seen", id, 60);
  const { seenAt } = seenSchema.parse(await req.json());
  await repo.markNoticesSeen(id, new Date(seenAt));
}
