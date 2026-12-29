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
  StudyYear,
  TakedownRequesterType,
  TakedownStatus,
  TakedownTrack,
  UserRole,
} from "./types";

/** Thứ tự hiển thị của các trường, mọi nơi dùng chung. OTHER luôn đứng cuối. */
export const schools = [
  "UET",
  "HUS",
  "USSH",
  "ULIS",
  "UEB",
  "UED",
  "VJU",
  "UMP",
  "UL",
  "HSB",
  "IS",
  "SIS",
  "VNU",
  "OTHER",
] as const satisfies readonly School[];

const otherSchool = "Đơn vị khác thuộc VNU";

/** Nhãn ngắn. */
export const schoolLabels: Record<School, string> = {
  UET: "UET",
  HUS: "HUS",
  USSH: "USSH",
  ULIS: "ULIS",
  UEB: "UEB",
  UED: "UEd",
  VJU: "VJU",
  UMP: "UMP",
  UL: "UL",
  HSB: "HSB",
  IS: "IS",
  SIS: "SIS",
  VNU: "Tài liệu chung ĐHQGHN",
  OTHER: otherSchool,
};

/** Mã ngắn ghi trên nhãn cạnh môn học và tài liệu. */
export const schoolCodes: Record<School, string> = {
  ...schoolLabels,
  VNU: "VNU",
  OTHER: "Khác",
};

/** Tên đầy đủ. */
export const schoolNames: Record<School, string> = {
  UET: "Trường Đại học Công nghệ",
  HUS: "Trường Đại học Khoa học Tự nhiên",
  USSH: "Trường Đại học Khoa học Xã hội và Nhân văn",
  ULIS: "Trường Đại học Ngoại ngữ",
  UEB: "Trường Đại học Kinh tế",
  UED: "Trường Đại học Giáo dục",
  VJU: "Trường Đại học Việt Nhật",
  UMP: "Trường Đại học Y Dược",
  UL: "Trường Đại học Luật",
  HSB: "Trường Quản trị và Kinh doanh",
  IS: "Trường Quốc tế",
  SIS: "Trường Các khoa học liên ngành và Nghệ thuật",
  VNU: "Tài liệu chung ĐHQGHN",
  OTHER: otherSchool,
};

export const studyYearLabels: Record<StudyYear, string> = {
  "1": "Năm 1",
  "2": "Năm 2",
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
  A: "Khẩn cấp",
  B: "Bản quyền",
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
  removed: "Đã gỡ hẳn",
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

export const anonymousUserLabel = "Người dùng ẩn danh";
export const deletedUserLabel = "Người dùng đã xóa tài khoản";
/** Tên người đăng của tài liệu do nhóm VNUDocs tự đưa lên. */
export const officialUserLabel = "Admin VNUDocs";
