import type { ApprovalChecks } from "@/lib/admin-api";
import type { AdminAnnouncement, AnnouncementDraft } from "@/lib/notices";
import type { AdminFeedback, FeedbackChange } from "@/lib/feedback";
import type { Loaded } from "@/components/use-loaded";
import type {
  AdminAccount,
  CaseUploader,
  OverviewResponse,
  RequestedCourse,
} from "@/lib/admin-api";
import type { LockDraft } from "@/lib/admin-forms";
import type { DocumentView } from "@/lib/data";
import type { TakedownAction, TakedownRecord } from "@/lib/takedown";
import type {
  Course,
  DocumentStatus,
  IsoDateTime,
  Report,
  ReportStatus,
  TakedownRequest,
  User,
} from "@/lib/types";
import type { AdminList } from "./use-linked-list";

/** Phần giao diện quản trị cần, giống nhau ở dữ liệu thật và dữ liệu mẫu. */

export interface AdminSummary {
  documentCount: number;
  reportCount: number;
  caseCount: number;
  /** Thư góp ý chưa ai đọc. */
  feedbackCount: number;
  documents: OverviewResponse["queue"]["documents"];
  reports: OverviewResponse["queue"]["reports"];
  cases: (TakedownRecord & { id: string; title: string })[];
}

export interface AdminCase extends TakedownRecord {
  id: string;
  title: string;
  /** null khi người đăng đã xóa tài liệu. */
  documentStatus: DocumentStatus | null;
  uploader: CaseUploader | null;
  /** Tài liệu do nhóm VNUDocs tự đưa lên. */
  isOfficial: boolean;
  /** Chữ thay cho nội dung khi bản mẫu không lưu nó. */
  details:
    | Pick<
        TakedownRequest,
        "reason" | "evidence" | "requester" | "counterNotice"
      >
    | string;
  isFromReport: boolean;
  /** Lúc ghi là đã báo cho các bên. */
  notifiedAt: IsoDateTime | null;
}

export interface AdminReport extends Omit<Report, "reporterId"> {
  title: string;
  documentStatus: DocumentStatus | null;
  reporterNickname: string | null;
  /** Hồ sơ khẩn cấp đã mở từ báo cáo này. */
  openedCaseId: string | null;
}

/** Mọi việc đều ném lỗi khi chưa làm được. */
export interface PendingDocuments {
  /** Gửi trước đứng trước. */
  list: AdminList<DocumentView>;
  approve: (id: string, checks: ApprovalChecks) => Promise<void>;
  reject: (id: string, reason: string) => Promise<void>;
}

export interface AdminCases {
  /** Gấp hơn đứng trước, đã đóng ở cuối. */
  list: AdminList<AdminCase>;
  act: (
    item: AdminCase,
    action: TakedownAction,
    options: { reason?: string; isNotified?: boolean },
  ) => Promise<void>;
}

export interface AdminInbox {
  /** Mới gửi đứng trước. */
  list: AdminList<AdminFeedback>;
  change: (id: string, change: FeedbackChange) => Promise<void>;
  remove: (id: string) => Promise<void>;
}

export interface AdminReports {
  /** Đang mở đứng trước. */
  list: AdminList<AdminReport>;
  setStatus: (id: string, status: ReportStatus) => Promise<void>;
  /** Báo cáo đã đóng có mở lại được không. */
  canReopen: boolean;
  /** Mở hồ sơ khẩn cấp rồi đóng báo cáo. Trả về mã hồ sơ. */
  escalate: (report: AdminReport) => Promise<string>;
}

export interface AdminAccounts {
  users: Loaded<readonly AdminAccount[]>;
  moderate: (user: User, draft: LockDraft) => Promise<void>;
}

export interface AdminCourseList {
  courses: readonly Course[];
  /** Số tài liệu đã đăng theo slug. */
  counts: Readonly<Record<string, number>>;
  save: (course: Course, isNew: boolean) => Promise<void>;
  canChangeSchool: boolean;
}

/** Đọc ở server cho trang môn học, null ở chế độ mẫu. */
export type CourseSource = Pick<AdminCourseList, "courses" | "counts"> | null;

export type RequestedCourses = Loaded<readonly RequestedCourse[]>;

export interface AdminAnnouncementList {
  list: Loaded<AdminAnnouncement[]>;
  /** `item` là null khi viết thông báo mới. */
  save: (
    item: AdminAnnouncement | null,
    draft: AnnouncementDraft,
    /** Từ 0 tới 1, tính trên mọi tệp phải tải lên. */
    onProgress: (fraction: number) => void,
  ) => Promise<void>;
  remove: (id: string) => Promise<void>;
}
