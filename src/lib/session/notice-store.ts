import {
  compareAnnouncements,
  getAnnouncementState,
  type AccountNotices,
  type AdminAnnouncement,
  type Announcement,
} from "@/lib/notices";
import { createRecordStore } from "./browser-store";
import { accountNoticeSeeds, announcementSeeds, MOCK_NOW } from "./mock-source";

/** Thông báo mẫu. Chỉ đổi trong trình duyệt này. */
type Change = AdminAnnouncement | { isDeleted: true };

const changeStore = createRecordStore(
  "announcements",
  (value): value is Change =>
    typeof value === "object" &&
    value !== null &&
    ("isDeleted" in value ||
      ("title" in value && "media" in value && Array.isArray(value.media))),
);
const seenStore = createRecordStore(
  "notices-seen",
  (value): value is string => typeof value === "string",
);

export function useMockAdminAnnouncements(): AdminAnnouncement[] {
  const changes = changeStore.useValue();
  return [
    ...new Map<string, Change>([
      ...announcementSeeds.map((item) => [item.id, item] as const),
      ...Object.entries(changes),
    ]).values(),
  ]
    .filter((item): item is AdminAnnouncement => !("isDeleted" in item))
    .toSorted(
      (a, b) =>
        Number(a.publishedAt !== null) - Number(b.publishedAt !== null) ||
        compareAnnouncements(
          { ...a, publishedAt: a.publishedAt ?? a.updatedAt },
          { ...b, publishedAt: b.publishedAt ?? b.updatedAt },
        ),
    );
}

export const useMockAnnouncements = (): Announcement[] =>
  useMockAdminAnnouncements().flatMap((item) =>
    item.publishedAt !== null && getAnnouncementState(item, MOCK_NOW) === "live"
      ? [{ ...item, publishedAt: item.publishedAt }]
      : [],
  );

export const saveMockAnnouncement = (item: AdminAnnouncement) =>
  changeStore.setItem(item.id, item);
export const deleteMockAnnouncement = (id: string) =>
  changeStore.setItem(id, { isDeleted: true });

export function useMockAccountNotices(userId: string | null): AccountNotices {
  const seen = seenStore.useValue();
  return userId === null
    ? { seenAt: null, items: [] }
    : { seenAt: seen[userId] ?? null, items: accountNoticeSeeds(userId) };
}
export const seeMockNotices = (userId: string, seenAt: string) =>
  seenStore.setItem(userId, seenAt);
