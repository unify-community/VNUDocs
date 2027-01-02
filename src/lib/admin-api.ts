import type { Review } from "@/modules/moderation/moderation.types";
import type { AdminStats } from "@/lib/admin-stats";
import { api, getAllPages, sendTakedown } from "./client-api";
import type { DocumentView } from "./data";
import type { AdminAnnouncement, AnnouncementRequest } from "./notices";
import type { AdminFeedback, FeedbackChange } from "./feedback";
import { putFile } from "./put-file";
import type { SecurityPeriod, SecurityReport } from "./security";
import { reportReasonLabels, reportStatusLabels, schoolLabels } from "./labels";
import type { TakedownAction } from "./takedown";
import type {
  Course,
  Document,
  DocumentStatus,
  IsoDateTime,
  LockLevel,
  Report,
  School,
  TakedownRequest,
  User,
} from "./types";

/** Các API chỉ quản trị viên gọi được. Quyền do máy chủ kiểm tra. */

export type QueueCase = Pick<
  TakedownRequest,
  | "id"
  | "documentId"
  | "track"
  | "requesterType"
  | "status"
  | "receivedAt"
  | "hiddenAt"
  | "counterDeadlineAt"
  | "resolvedAt"
> & { title: string; counteredAt: IsoDateTime | null };

export interface OverviewResponse {
  pendingDocuments: number;
  openReports: number;
  openTakedowns: number;
  newFeedback: number;
  /** Mỗi loại chỉ có phần đầu, gấp hơn hoặc gửi trước đứng trước. */
  queue: {
    documents: Pick<Document, "id" | "title" | "type" | "uploadedAt">[];
    reports: (Pick<Report, "id" | "documentId" | "reason" | "createdAt"> & {
      title: string;
    })[];
    cases: QueueCase[];
  };
}
export const getOverview = (signal?: AbortSignal) =>
  api.get<OverviewResponse>("admin/overview", signal);

/** Số liệu của cả kho cho biểu đồ, không có thông tin cá nhân. */
export const getStats = (signal?: AbortSignal) =>
  api.get<AdminStats>("admin/stats", signal);

export const getSecurityReport = (days: SecurityPeriod, signal?: AbortSignal) =>
  api.get<SecurityReport>(`admin/security?days=${days}`, signal);

export const getFeedbackPage = (query: string, signal?: AbortSignal) =>
  api.get<AdminFeedback[]>(`admin/feedback?${query}`, signal);
export const changeFeedback = (id: string, change: FeedbackChange) =>
  api.patch(`admin/feedback/${encodeURIComponent(id)}`, change);
export const deleteFeedback = (id: string) =>
  api.delete(`admin/feedback/${encodeURIComponent(id)}`);

export const getPendingPage = (query: string, signal?: AbortSignal) =>
  api.get<DocumentView[]>(`admin/documents?${query}`, signal);
export type ApprovalChecks = Extract<Review, { status: "published" }>["checks"];
export const reviewDocument = (
  id: string,
  review:
    | { status: "published"; checks: ApprovalChecks }
    | { status: "rejected"; reason: string },
) => api.patch(`documents/${encodeURIComponent(id)}`, review);

export type ReportRow = Omit<Report, "reporterId"> & {
  title: string;
  documentStatus: DocumentStatus;
  reporterNickname: string | null;
  resolutionNote: string | null;
};
export const getReportPage = (query: string, signal?: AbortSignal) =>
  api.get<ReportRow[]>(`admin/reports?status=all&${query}`, signal);
export const closeReport = (
  id: string,
  status: "resolved" | "dismissed",
  resolutionNote = `Quản trị viên đánh dấu: ${reportStatusLabels[status].toLowerCase()}.`,
) =>
  api.patch(`admin/reports/${encodeURIComponent(id)}`, {
    status,
    resolutionNote,
  });

/** Ghi mã hồ sơ vào ghi chú của báo cáo, để sau này mở lại được hồ sơ đó. */
const OPENED_CASE = "Đã mở hồ sơ khẩn cấp ";
export const toOpenedCaseNote = (caseId: string) => OPENED_CASE + caseId;
export const getOpenedCaseId = (note: string | null) =>
  note?.startsWith(OPENED_CASE) ? note.slice(OPENED_CASE.length) : null;

const REASON_MAX = 2000;
/** Mở hồ sơ luồng A từ một báo cáo. Trả về mã hồ sơ. */
export async function openUrgentCase({
  documentId,
  reason,
  details,
}: Pick<Report, "documentId" | "reason" | "details">): Promise<string> {
  const text = `Mở từ báo cáo vi phạm: ${reportReasonLabels[reason]}. ${details}`;
  const { id } = await sendTakedown({
    track: "A",
    documentId,
    requesterType: "other",
    reason: text.trim().slice(0, REASON_MAX),
    evidence: [],
  });
  return id;
}

export interface CaseUploader extends Pick<
  User,
  "id" | "nickname" | "school" | "role" | "lock"
> {
  /** Chỉ để soạn thư báo. */
  email: string | null;
}
export type TakedownRow = TakedownRequest & {
  documentTitle: string;
  documentStatus: DocumentStatus;
  uploader: CaseUploader | null;
  /** Tài liệu do nhóm VNUDocs tự đưa lên. */
  isOfficial: boolean;
  notifiedAt: IsoDateTime | null;
  resolutionNote: string | null;
};
export const getTakedownPage = (query: string, signal?: AbortSignal) =>
  api.get<TakedownRow[]>(`admin/takedown?${query}`, signal);
export const sendTakedownAction = (
  id: string,
  input: {
    action: TakedownAction;
    resolutionNote?: string;
    /** Máy chủ chỉ ghi lại khi việc này là tạm ẩn. */
    notified?: boolean;
  },
) => api.patch(`admin/takedown/${encodeURIComponent(id)}`, input);

const toUserPath = (id: string) => `admin/users/${encodeURIComponent(id)}`;
export interface SanctionEntry {
  id: string;
  level: LockLevel | "lifted";
  reason: string;
  createdAt: IsoDateTime;
  unlockAt: IsoDateTime | null;
}
export const getSanctions = (id: string, signal: AbortSignal) =>
  api.get<SanctionEntry[]>(`${toUserPath(id)}/sanctions`, signal);

export type RestorableDocument = DocumentView & {
  hiddenReason?: string | null;
};
export const getRestorable = (signal: AbortSignal) =>
  getAllPages((page) =>
    api.get<RestorableDocument[]>(
      `admin/documents?status=restorable&${page}`,
      signal,
    ),
  );
export const restoreDocument = (id: string) =>
  api.post(`documents/${encodeURIComponent(id)}/restore`);
export type AdminAccount = User & { currentTermPoints: number };
export const getAllUsers = (signal?: AbortSignal) =>
  getAllPages((page) => api.get<AdminAccount[]>(`admin/users?${page}`, signal));
export const sendSanction = (
  id: string,
  {
    level,
    reason,
    unlockAt,
  }: {
    /** null là mở khóa hoặc bỏ cảnh cáo. */
    level: LockLevel | null;
    reason: string;
    unlockAt: IsoDateTime | null;
  },
) =>
  api.post(`${toUserPath(id)}/sanctions`, {
    level: level ?? "lifted",
    reason,
    ...(unlockAt !== null && { unlockAt }),
  });

export interface UserDocument extends Pick<
  Document,
  "id" | "title" | "type" | "status" | "uploadedAt"
> {
  courseName: string;
  upvotes: number;
  downvotes: number;
  downloads: number;
  bookmarks: number;
}
export const getUserDocuments = (id: string, signal?: AbortSignal) =>
  getAllPages((page) =>
    api.get<UserDocument[]>(`${toUserPath(id)}/documents?${page}`, signal),
  );
export const deleteUserAvatar = (id: string) =>
  api.delete(`${toUserPath(id)}/avatar`);

export const getAdminAnnouncements = (signal?: AbortSignal) =>
  api.get<AdminAnnouncement[]>("admin/announcements", signal);
const mediaExtensions: Record<string, string | undefined> = {
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
/** Tải tệp thẳng lên kho, trả về vé để gắn tệp khi lưu thông báo. */
export async function uploadAnnouncementMedia(
  file: Blob,
  onProgress: (fraction: number) => void,
): Promise<string> {
  const { ticket, ...target } = await api.post<{
    url: string;
    mime: string;
    ticket: string;
  }>("admin/announcements/media", {
    filename: `notice.${mediaExtensions[file.type] ?? "jpg"}`,
    sizeBytes: file.size,
  });
  await putFile(target, file, { onProgress });
  return ticket;
}
type AnnouncementBody = AnnouncementRequest & {
  media: ({ alt: string } & ({ id: string } | { ticket: string }))[];
};
export const saveAnnouncement = (id: string | null, body: AnnouncementBody) =>
  id === null
    ? api.post("admin/announcements", body)
    : api.patch(`admin/announcements/${encodeURIComponent(id)}`, body);
export const deleteAnnouncement = (id: string) =>
  api.delete(`admin/announcements/${encodeURIComponent(id)}`);

export const createCourse = (course: Course) =>
  api.post("admin/courses", course);
/** Máy chủ không đổi được trường của một môn đã có. */
export const updateCourse = ({
  slug,
  code,
  name,
  credits,
  semesters,
  aliases,
}: Course) =>
  api.patch(`admin/courses/${encodeURIComponent(slug)}`, {
    code,
    name,
    credits,
    semesters,
    aliases,
  });

export interface RequestedCourse extends Pick<
  Course,
  "slug" | "code" | "name"
> {
  school: School;
  requestCount: number;
  /** null khi không biết. */
  lastRequestedAt: IsoDateTime | null;
}
export const getRequestedCourses = async (
  signal?: AbortSignal,
): Promise<RequestedCourse[]> => {
  const rows = await getAllPages((page) =>
    api.get<(Omit<RequestedCourse, "school"> & { school: string })[]>(
      `admin/requests?${page}`,
      signal,
    ),
  );
  return rows.map((row) => ({
    ...row,
    school: Object.hasOwn(schoolLabels, row.school)
      ? (row.school as School)
      : "OTHER",
  }));
};
