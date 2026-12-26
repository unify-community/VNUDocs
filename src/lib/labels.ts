import type {
  ConsentAction,
  ConsentDocType,
  DocumentFormat,
  DocumentStatus,
  DocumentType,
  LockLevel,
  ReportReason,
  ReportStatus,
  School,
  Semester,
  TakedownRequesterType,
  TakedownStatus,
  TakedownTrack,
  UserRole,
} from "./types";

export const schoolLabels: Record<School, string> = {
  UET: "UET",
  HUS: "HUS",
  USSH: "USSH",
  OTHER: "Trường khác thuộc VNU",
};

export const semesterLabels: Record<Semester, string> = {
  HK1: "Học kỳ 1",
  HK2: "Học kỳ 2",
  HK3: "Học kỳ 3",
  HK4: "Học kỳ 4",
};

export const documentTypeLabels: Record<DocumentType, string> = {
  exam: "Đề thi",
  slide: "Slide PDF",
  lab: "Lab/Code",
  note: "Ghi chú",
};

export const documentFormatLabels: Record<DocumentFormat, string> = {
  pdf: "PDF",
  markdown: "Markdown",
  code: "Code",
};

export const documentStatusLabels: Record<DocumentStatus, string> = {
  uploading: "Đang tải lên",
  pending: "Chờ duyệt",
  published: "Đã duyệt",
  rejected: "Bị từ chối",
  hidden: "Tạm ẩn",
  removed: "Đã gỡ",
};

export const userRoleLabels: Record<UserRole, string> = {
  student: "Sinh viên",
  admin: "Quản trị viên",
};

export const lockLevelLabels: Record<LockLevel, string> = {
  warning: "Cảnh cáo",
  temporary: "Khóa tạm thời",
  permanent: "Khóa vĩnh viễn",
};

export const reportReasonLabels: Record<ReportReason, string> = {
  copyright: "Vi phạm bản quyền",
  confidential_exam: "Đề thi bảo mật hoặc đang diễn ra",
  personal_data: "Lộ dữ liệu cá nhân",
  malware: "Mã độc hoặc liên kết lừa đảo",
  wrong_information: "Sai môn học hoặc sai thông tin",
  other: "Lý do khác",
};

export const reportStatusLabels: Record<ReportStatus, string> = {
  open: "Chờ xử lý",
  resolved: "Đã xử lý",
  dismissed: "Đã bỏ qua",
};

export const takedownTrackLabels: Record<TakedownTrack, string> = {
  A: "Luồng A: Khẩn cấp",
  B: "Luồng B: Bản quyền",
};

export const takedownRequesterTypeLabels: Record<
  TakedownRequesterType,
  string
> = {
  authority: "Cơ quan nhà nước có thẩm quyền",
  rights_holder: "Chủ thể quyền",
  other: "Người báo cáo khác",
};

export const takedownStatusLabels: Record<TakedownStatus, string> = {
  received: "Đã tiếp nhận",
  hidden: "Đang tạm ẩn",
  countered: "Đã có phản đối",
  restored: "Đã khôi phục",
  removed: "Đã gỡ vĩnh viễn",
  dismissed: "Không chấp nhận",
};

export const consentDocTypeLabels: Record<ConsentDocType, string> = {
  terms: "Điều khoản sử dụng",
  privacy: "Xử lý dữ liệu cá nhân",
  upload_commitment: "Cam kết bản quyền khi tải lên",
};

export const consentActionLabels: Record<ConsentAction, string> = {
  accepted: "Đã đồng ý",
  withdrawn: "Đã rút đồng ý",
};

export const deletedUserLabel = "Người dùng đã xóa tài khoản";
