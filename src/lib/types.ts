/** Chuỗi ISO 8601 có múi giờ, ví dụ "2026-12-26T12:00:00+07:00". */
export type IsoDateTime = string;

export type School =
  | "UET"
  | "HUS"
  | "USSH"
  | "ULIS"
  | "UEB"
  | "UED"
  | "VJU"
  | "UMP"
  | "UL"
  | "HSB"
  | "IS"
  | "SIS"
  | "VNU"
  | "OTHER";

/** Học kỳ dự kiến của môn trong chương trình, không phải "Kỳ học" của tài liệu. */
/** Học kỳ của chương trình trong dữ liệu gốc. Giao diện gộp thành năm học. */
export type Semester = "HK1" | "HK2" | "HK3" | "HK4";
export type StudyYear = "1" | "2";

export interface Course {
  scope?: "VNU_COMMON" | "SHARED" | "SCHOOL_SPECIFIC";
  /** Mã viết thường, dấu chấm đổi thành gạch ngang. Dùng cho /courses/[slug]. */
  slug: string;
  code: string;
  name: string;
  credits: number;
  semesters: readonly Semester[];
  school: School;
  aliases: readonly string[];
}

export type DocumentType = "exam" | "slide" | "lab" | "note";
export type DocumentFormat = "pdf" | "markdown" | "code";
export type DocumentStatus =
  "uploading" | "pending" | "published" | "rejected" | "hidden" | "removed";

export interface Document {
  id: string;
  title: string;
  type: DocumentType;
  format: DocumentFormat;
  status: DocumentStatus;
  courseSlug: string;
  /** null khi người đăng đã xóa tài khoản và chọn ẩn danh hóa tài liệu. */
  uploaderId: string | null;
  /** "Kỳ học" của tài liệu, ví dụ "Kỳ 1, 2025-2026". */
  studyTerm: string | null;
  /** null với định dạng không chia trang. */
  pageCount: number | null;
  /** Ảnh chụp trang đầu. Chưa có thì `DocumentCover` vẽ tạm một trang. */
  previewUrl?: string | null;
  sizeBytes: number;
  uploadedAt: IsoDateTime;
  approvedAt: IsoDateTime | null;
  rejectedAt: IsoDateTime | null;
  rejectionReason: string | null;
}

export type UserRole = "student" | "admin";
export type LockLevel = "warning" | "temporary" | "permanent";

export interface AccountLock {
  /** "warning" chỉ là cảnh cáo, tài khoản vẫn dùng bình thường. */
  level: LockLevel;
  reason: string;
  /** Ngày mở khóa, chỉ có với mức "temporary". */
  unlockAt: IsoDateTime | null;
}

export interface User {
  id: string;
  nickname: string;
  /** Vừa đổi nickname thì đây là lúc được đổi tiếp. Chỉ có ở tài khoản của mình. */
  nicknameUnlockAt?: IsoDateTime | null;
  /** Ảnh vuông 256 x 256 do người dùng tự tải lên. null thì hiện ký tự. */
  avatarUrl: string | null;
  school: School;
  faculty: string;
  cohort: string;
  role: UserRole;
  showOnLeaderboard: boolean;
  lock: AccountLock | null;
}

export type VoteValue = 1 | -1;

export interface Vote {
  userId: string;
  documentId: string;
  value: VoteValue;
  /** Thời điểm vote, cập nhật lại khi đổi vote. */
  votedAt: IsoDateTime;
}

export interface Bookmark {
  userId: string;
  documentId: string;
  createdAt: IsoDateTime;
}

export type ReportReason =
  | "copyright"
  | "confidential_exam"
  | "personal_data"
  | "malware"
  | "wrong_information"
  | "other";
export type ReportStatus = "open" | "resolved" | "dismissed";

export interface Report {
  id: string;
  documentId: string;
  reporterId: string;
  reason: ReportReason;
  details: string;
  status: ReportStatus;
  createdAt: IsoDateTime;
}

export interface DocumentRequest {
  userId: string;
  courseSlug: string;
  createdAt: IsoDateTime;
}

/** A: khẩn cấp, phi bản quyền. B: bản quyền. */
export type TakedownTrack = "A" | "B";
export type TakedownRequesterType = "authority" | "rights_holder" | "other";
export type TakedownStatus =
  "received" | "hidden" | "countered" | "restored" | "removed" | "dismissed";

/** Bên yêu cầu hoặc bên phản đối. Luồng A chỉ cần đường dẫn và mô tả. */
export interface TakedownParty {
  name: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  idNumber: string | null;
  authorization: string | null;
}

export interface CounterNotice {
  party: TakedownParty;
  statement: string;
  evidence: readonly string[];
  submittedAt: IsoDateTime;
}

export interface TakedownRequest {
  id: string;
  documentId: string;
  track: TakedownTrack;
  requesterType: TakedownRequesterType;
  requester: TakedownParty;
  reason: string;
  evidence: readonly string[];
  status: TakedownStatus;
  receivedAt: IsoDateTime;
  hiddenAt: IsoDateTime | null;
  /** Hạn phản đối 10 ngày làm việc, chỉ có ở luồng B. */
  counterDeadlineAt: IsoDateTime | null;
  counterNotice: CounterNotice | null;
  resolvedAt: IsoDateTime | null;
}

export type ConsentDocType = "terms" | "privacy" | "upload_commitment";
export type ConsentAction = "accepted" | "withdrawn";

export interface ConsentLog {
  id: string;
  userId: string;
  documentId: string | null;
  docType: ConsentDocType;
  version: string;
  purpose: string;
  action: ConsentAction;
  createdAt: IsoDateTime;
}
