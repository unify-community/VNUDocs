import { sql } from "drizzle-orm";
import {
  pgTable,
  pgView,
  text,
  boolean,
  date,
  integer,
  timestamp,
  uuid,
  primaryKey,
  foreignKey,
  index,
  jsonb,
  pgEnum,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { feedbackKinds, feedbackStatuses } from "@/lib/feedback";
import { securityKinds } from "@/lib/security";
import type { AccountLock, TakedownParty, CounterNotice } from "@/lib/types";

const time = (name: string) => timestamp(name, { withTimezone: true });
const created = () => time("created_at").notNull().defaultNow();
const updated = () =>
  time("updated_at")
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());
const id = () => uuid("id").defaultRandom().primaryKey();

export const schools = pgTable("schools", {
  code: text().primaryKey(),
  name: text().notNull().default(""),
});
export const NICKNAME_INDEX = "users_nickname_key";
export const user = pgTable(
  "users",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text(),
    createdAt: created(),
    updatedAt: updated(),
    school: text().references(() => schools.code),
    faculty: text(),
    cohort: text(),
    nickname: text(),
    /** Lần đổi gần nhất. Lần đặt đầu tiên không tính, nên vẫn là null. */
    nicknameChangedAt: timestamp("nickname_changed_at", { withTimezone: true }),
    avatarUrl: text("avatar_url"),
    avatarKey: text("avatar_key"),
    avatarBytes: integer("avatar_bytes").notNull().default(0),
    role: text({ enum: ["student", "admin"] })
      .notNull()
      .default("student"),
    showOnLeaderboard: boolean("show_on_leaderboard").notNull().default(false),
    lock: jsonb().$type<AccountLock>(),
  },
  // "An.K70" và "an.k70" là một nickname. Chưa lập hồ sơ thì là null, không tính.
  (t) => [
    uniqueIndex(NICKNAME_INDEX).on(sql`lower(normalize(${t.nickname}, NFKC))`),
  ],
);
export const avatarUploads = pgTable(
  "avatar_uploads",
  {
    token: uuid().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sizeBytes: integer("size_bytes").notNull(),
    confirmed: boolean().notNull().default(false),
    createdAt: created(),
  },
  (t) => [index().on(t.createdAt), index().on(t.userId)],
);
const uid = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });
export const session = pgTable(
  "sessions",
  {
    id: text().primaryKey(),
    token: text().unique().notNull(),
    userId: uid(),
    expiresAt: time("expires_at").notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index().on(t.userId)],
);
export const account = pgTable(
  "accounts",
  {
    id: text().primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: uid(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: time("access_token_expires_at"),
    refreshTokenExpiresAt: time("refresh_token_expires_at"),
    scope: text(),
    password: text(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [unique().on(t.providerId, t.accountId), index().on(t.userId)],
);
export const verification = pgTable(
  "verifications",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: time("expires_at").notNull(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index().on(t.identifier)],
);
// The legacy SQL table "courses" holds school offerings. Its slug remains
// the stable target of document, semester, alias and request foreign keys.
export const courseDefinitions = pgTable(
  "course_definitions",
  {
    code: text().notNull(),
    namespace: text().notNull(),
    name: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.code, t.namespace] })],
);

export const schoolCourses = pgTable(
  "courses",
  {
    slug: text().primaryKey(),
    code: text().notNull(),
    namespace: text().notNull(),
    school: text()
      .notNull()
      .references(() => schools.code),
    credits: integer().notNull(),
  },
  (t) => [
    unique().on(t.school, t.code),
    foreignKey({
      columns: [t.code, t.namespace],
      foreignColumns: [courseDefinitions.code, courseDefinitions.namespace],
    }).onUpdate("cascade"),
  ],
);

export const courses = pgView("course_listing", {
  slug: text().notNull(),
  code: text().notNull(),
  name: text().notNull(),
  school: text().notNull(),
  credits: integer().notNull(),
  scope: text().$type<"VNU_COMMON" | "SHARED" | "SCHOOL_SPECIFIC">().notNull(),
}).existing();
const course = () =>
  text("course_slug")
    .notNull()
    .references(() => schoolCourses.slug);
export const courseSemesters = pgTable(
  "course_semesters",
  {
    courseSlug: text("course_slug")
      .notNull()
      .references(() => schoolCourses.slug, { onDelete: "cascade" }),
    position: integer().notNull(),
    semester: text().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.courseSlug, t.position] }),
    unique().on(t.courseSlug, t.semester),
  ],
);
export const aliases = pgTable(
  "course_aliases",
  { courseSlug: course(), alias: text().notNull() },
  (t) => [primaryKey({ columns: [t.courseSlug, t.alias] })],
);
export const categories = pgTable("categories", {
  type: text().primaryKey(),
  label: text().notNull().default(""),
});
export const status = pgEnum("document_status", [
  "uploading",
  "pending",
  "published",
  "rejected",
  "hidden",
  "removed",
]);
export const documentFormats = pgTable("document_formats", {
  format: text().primaryKey(),
  mime: text().notNull(),
});
export const fileExtensions = pgTable("file_extensions", {
  extension: text().primaryKey(),
  format: text()
    .notNull()
    .references(() => documentFormats.format),
});
export const documents = pgTable(
  "documents",
  {
    id: id(),
    title: text().notNull(),
    courseSlug: course(),
    type: text()
      .notNull()
      .references(() => categories.type),
    uploaderId: text("uploader_id").references(() => user.id, {
      onDelete: "set null",
    }),
    lecturer: text(),
    studyTerm: text("study_term"),
    pageCount: integer("page_count"),
    sizeBytes: integer("size_bytes").notNull(),
    extension: text()
      .notNull()
      .references(() => fileExtensions.extension),
    objectKey: text("object_key").unique(),
    fileHash: text("file_hash"),
    downloadCount: integer("download_count").notNull().default(0),
    uploadedAt: time("uploaded_at").defaultNow().notNull(),
    status: status().notNull().default("uploading"),
    reviewerId: text("reviewer_id").references(() => user.id, {
      onDelete: "set null",
    }),
    approvedAt: time("approved_at"),
    rejectedAt: time("rejected_at"),
    rejectionReason: text("rejection_reason"),
    hiddenAt: time("hidden_at"),
    hiddenReason: text("hidden_reason"),
    removedAt: time("removed_at"),
    removedBy: text("removed_by").references(() => user.id, {
      onDelete: "set null",
    }),
  },
  (t) => [
    index().on(t.status, t.uploadedAt),
    index().on(t.courseSlug),
    index().on(t.uploaderId),
    index().on(t.fileHash),
    uniqueIndex("documents_active_hash_unique")
      .on(t.fileHash)
      .where(
        sql`${t.fileHash} is not null and ${t.status} in ('pending', 'published', 'hidden', 'removed')`,
      ),
    index("documents_object_key_not_null_idx")
      .on(t.uploaderId)
      .where(sql`${t.objectKey} is not null`),
    index("documents_uploading_at_idx")
      .on(t.uploadedAt)
      .where(sql`${t.status} = 'uploading'`),
  ],
);
const doc = () =>
  uuid("document_id")
    .notNull()
    .references(() => documents.id, { onDelete: "cascade" });
export const tags = pgTable("tags", { name: text().primaryKey() });
export const documentTags = pgTable(
  "document_tags",
  {
    documentId: doc(),
    tag: text()
      .notNull()
      .references(() => tags.name),
  },
  (t) => [primaryKey({ columns: [t.documentId, t.tag] }), index().on(t.tag)],
);
export const consentVersions = pgTable(
  "consent_versions",
  {
    docType: text("doc_type").notNull(),
    version: text().notNull(),
    purpose: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.docType, t.version] })],
);
export const consents = pgTable(
  "consent_logs",
  {
    id: id(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    documentId: uuid("document_id").references(() => documents.id, {
      onDelete: "set null",
    }),
    docType: text("doc_type").notNull(),
    version: text().notNull(),
    action: text().notNull(),
    createdAt: created(),
  },
  (t) => [
    index().on(t.userId, t.docType, t.createdAt),
    foreignKey({
      columns: [t.docType, t.version],
      foreignColumns: [consentVersions.docType, consentVersions.version],
      name: "consent_logs_version_fk",
    }),
  ],
);
export const reports = pgTable(
  "reports",
  {
    id: id(),
    reporterId: text("reporter_id").references(() => user.id, {
      onDelete: "set null",
    }),
    documentId: doc(),
    reason: text().notNull(),
    details: text().notNull(),
    status: text().notNull().default("open"),
    resolvedBy: text("resolved_by").references(() => user.id, {
      onDelete: "set null",
    }),
    resolvedAt: time("resolved_at"),
    resolutionNote: text("resolution_note"),
    createdAt: created(),
  },
  (t) => [index().on(t.documentId)],
);
export const votes = pgTable(
  "votes",
  {
    userId: uid(),
    documentId: doc(),
    value: integer().notNull(),
    votedAt: time("voted_at")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.documentId] }),
    index().on(t.documentId),
  ],
);
/** Tài khoản nào đã được tính lượt tải cho tài liệu nào. */
export const documentDownloads = pgTable(
  "document_downloads",
  { userId: uid(), documentId: doc(), createdAt: created() },
  (t) => [
    primaryKey({ columns: [t.userId, t.documentId] }),
    index().on(t.documentId),
  ],
);
export const bookmarks = pgTable(
  "bookmarks",
  { userId: uid(), documentId: doc(), createdAt: created() },
  (t) => [primaryKey({ columns: [t.userId, t.documentId] })],
);
export const requests = pgTable(
  "document_requests",
  { userId: uid(), courseSlug: course(), createdAt: created() },
  (t) => [primaryKey({ columns: [t.userId, t.courseSlug] })],
);
export const takedowns = pgTable(
  "takedown_requests",
  {
    id: id(),
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id),
    track: text().notNull(),
    requesterType: text("requester_type").notNull(),
    requester: jsonb().$type<TakedownParty>().notNull(),
    reason: text().notNull(),
    status: text().notNull().default("received"),
    receivedAt: time("received_at").notNull().defaultNow(),
    hiddenAt: time("hidden_at"),
    counterDeadlineAt: time("counter_deadline_at"),
    counterNotice: jsonb("counter_notice").$type<CounterNotice>(),
    handlerId: text("handler_id").references(() => user.id, {
      onDelete: "set null",
    }),
    notifiedAt: time("notified_at"),
    restoredAt: time("restored_at"),
    resolutionNote: text("resolution_note"),
    resolvedAt: time("resolved_at"),
  },
  (t) => [index().on(t.documentId, t.status)],
);
export const takedownEvidence = pgTable(
  "takedown_evidence",
  {
    takedownId: uuid("takedown_id")
      .notNull()
      .references(() => takedowns.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    evidence: text().notNull(),
  },
  (t) => [primaryKey({ columns: [t.takedownId, t.position] })],
);
export const userSanctions = pgTable(
  "user_sanctions",
  {
    id: id(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    level: text({
      enum: ["warning", "temporary", "permanent", "lifted"],
    }).notNull(),
    reason: text().notNull(),
    unlockAt: time("unlock_at"),
    appealNote: text("appeal_note"),
    appealStatus: text("appeal_status"),
    createdAt: created(),
  },
  (t) => [index().on(t.userId, t.createdAt)],
);
/** `key` là khóa trong kho, không bao giờ gửi ra ngoài. */
export interface StoredMedia {
  id: string;
  key: string;
  bytes: number;
  alt: string;
}
/** Thông báo của web. Chưa có `published_at` là bản nháp. */
export const announcements = pgTable(
  "announcements",
  {
    id: id(),
    title: text().notNull(),
    body: text().notNull(),
    category: text({
      enum: ["news", "update", "event", "maintenance"],
    }).notNull(),
    /** Nhiều ảnh, hoặc đúng một video, theo thứ tự hiện ra. */
    media: jsonb().$type<StoredMedia[]>().notNull().default([]),
    mediaBytes: integer("media_bytes").notNull().default(0),
    linkLabel: text("link_label"),
    linkUrl: text("link_url"),
    isPinned: boolean("is_pinned").notNull().default(false),
    publishedAt: time("published_at"),
    expiresAt: time("expires_at"),
    authorId: text("author_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: created(),
    updatedAt: updated(),
  },
  (t) => [index().on(t.publishedAt)],
);
/** Ai lên hoặc rời nhóm đầu bảng xếp hạng, mỗi ngày so một lần. */
export const rankNotices = pgTable(
  "rank_notices",
  {
    id: id(),
    userId: uid(),
    /** Kỳ xếp hạng, ví dụ "2026-2". */
    term: text().notNull(),
    kind: text({ enum: ["entered", "dropped", "withdrawn"] }).notNull(),
    rank: integer(),
    createdAt: created(),
  },
  (t) => [index().on(t.userId, t.createdAt), index().on(t.term, t.userId)],
);
/** Mốc mới nhất mỗi người đã xem trong thông báo của tài khoản. */
export const noticeReads = pgTable("notice_reads", {
  userId: uid().primaryKey(),
  seenAt: time("seen_at").notNull(),
});
/** Lệnh khóa của tài khoản đã xóa, chờ áp lại nếu email đó đăng ký lần nữa. */
export const retainedLocks = pgTable("retained_locks", {
  emailHash: text("email_hash").primaryKey(),
  lock: jsonb().$type<AccountLock>().notNull(),
  createdAt: created(),
});
export const limits = pgTable(
  "rate_limits",
  {
    key: text().primaryKey(),
    count: integer().notNull(),
    expires: time("expires").notNull(),
  },
  (t) => [index().on(t.expires)],
);
/** Góp ý và báo lỗi người dùng gửi cho ban quản trị từ chân trang. */
export const feedback = pgTable(
  "feedback",
  {
    id: id(),
    userId: uid(),
    kind: text({ enum: feedbackKinds }).notNull(),
    message: text().notNull(),
    /** Trang đang mở lúc bấm gửi, chỉ có đường dẫn. */
    page: text(),
    images: jsonb().$type<StoredMedia[]>().notNull().default([]),
    imageBytes: integer("image_bytes").notNull().default(0),
    status: text({ enum: feedbackStatuses }).notNull().default("new"),
    /** Ghi chú nội bộ, người gửi không thấy. */
    note: text(),
    handlerId: text("handler_id").references(() => user.id, {
      onDelete: "set null",
    }),
    handledAt: time("handled_at"),
    createdAt: created(),
  },
  (t) => [index().on(t.status, t.createdAt), index().on(t.userId, t.createdAt)],
);
/**
 * Nhật ký an ninh, gộp theo giờ để một đợt tấn công không làm đầy bảng. `caller`
 * là mã băm của địa chỉ mạng, không lưu địa chỉ thật, email hay nội dung gửi lên.
 */
export const securityEvents = pgTable(
  "security_events",
  {
    hour: time("hour").notNull(),
    kind: text({ enum: securityKinds }).notNull(),
    action: text().notNull(),
    caller: text().notNull().default(""),
    count: integer().notNull().default(1),
    lastAt: time("last_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.hour, t.kind, t.action, t.caller] })],
);
/** Mọi thay đổi do quản trị viên làm. */
export const adminActions = pgTable(
  "admin_actions",
  {
    id: id(),
    actorId: text("actor_id").references(() => user.id, {
      onDelete: "set null",
    }),
    /** Phương thức và đường dẫn API, ví dụ "PATCH /documents/:id". */
    action: text().notNull(),
    /** Lựa chọn trong việc đó, ví dụ "published". */
    detail: text(),
    target: text(),
    createdAt: created(),
  },
  (t) => [index().on(t.createdAt), index().on(t.actorId, t.createdAt)],
);
/**
 * Người ghé web mỗi ngày, mỗi người một dòng. Mã được băm cùng với ngày nên
 * không nối được một người qua hai ngày, và không ghi trang đã xem.
 */
export const dailyVisitors = pgTable(
  "daily_visitors",
  {
    day: date().notNull(),
    visitor: text().notNull(),
    isMember: boolean("is_member").notNull(),
  },
  (t) => [primaryKey({ columns: [t.day, t.visitor] })],
);
