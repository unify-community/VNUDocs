/** Lỗi khi gọi API. `status` là 0 khi không tới được máy chủ. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly publicDocumentId?: string,
  ) {
    super(code);
    this.name = "ApiError";
  }
}

export const isApiError = (error: unknown, code?: string): error is ApiError =>
  error instanceof ApiError && (code === undefined || error.code === code);

const signInAgain = "Phiên đăng nhập đã hết. Đăng nhập lại rồi thử lại nhé.";
const reload = "Tải lại trang để xem trạng thái mới nhất.";
const missingDocument =
  "Tài liệu này không còn trên VNUDocs. Bạn tìm tài liệu khác nhé.";

const messages: Record<string, string> = {
  HUMAN_INVALID: "Chưa xác minh được. Vui lòng thử lại.",
  HUMAN_REQUIRED: "Vui lòng xác minh trước khi tiếp tục.",
  HUMAN_UNAVAILABLE:
    "Chưa kết nối được dịch vụ xác minh. Vui lòng thử lại sau.",
  INVALID_FACULTY: "Khoa này không thuộc trường đã chọn. Chọn lại khoa.",
  NICKNAME_TAKEN: "Nickname này đã có người dùng. Chọn tên khác nhé.",
  NICKNAME_COOLDOWN:
    "Nickname chỉ đổi được 7 ngày một lần. Các thay đổi chưa được lưu, tải lại trang để xem ngày đổi tiếp theo.",
  NETWORK: "Chưa kết nối được. Kiểm tra mạng rồi thử lại.",
  LOGIN_REQUIRED: signInAgain,
  UNAUTHORIZED: signInAgain,
  ACCESS_DENIED:
    "Tài khoản của bạn chưa làm được việc này. Tải lại trang để xem còn thiếu bước nào.",
  ORIGIN: "Yêu cầu bị chặn vì khác địa chỉ. Mở lại VNUDocs rồi thử lại.",
  INVALID_INPUT: "Có thông tin chưa hợp lệ. Kiểm tra lại các ô rồi gửi lại.",
  RATE_LIMIT: "Bạn thao tác hơi nhanh. Chờ một phút rồi thử lại.",
  DOCUMENT: missingDocument,
  COURSE: "Không tìm thấy môn học này. Chọn lại môn rồi thử lại.",
  SCHOOL: "Không tìm thấy trường này. Chọn lại trường rồi thử lại.",
  SHARED_COURSE:
    "Không thể đổi mã hoặc tên học phần chung từ một trường riêng lẻ.",
  COURSE_EXISTS: "Môn này đã có. Tìm môn đó để sửa nhé.",
  USER: `Không tìm thấy người dùng này. ${reload}`,
  ACCOUNT: `Không tìm thấy tài khoản này. ${reload}`,
  SELF_VOTE: "Bạn đăng tài liệu này nên không vote được.",
  FILE_TYPE: "Chưa nhận loại tệp này. Chọn tệp PDF, Markdown hoặc mã nguồn.",
  SIZE: "Tệp tải lên chưa trọn vẹn. Bấm gửi lại để thử lần nữa.",
  PDF: "Tệp này không phải PDF hợp lệ. Mở thử tệp rồi xuất lại PDF.",
  IMAGE: "Ảnh này không đọc được. Chọn ảnh JPG, PNG hoặc WebP khác.",
  UTF8: "Tệp chữ phải lưu ở dạng UTF-8. Lưu lại tệp rồi gửi lại.",
  FILE_PUBLISHED:
    "Tệp này đã được đăng. Nếu tài liệu dùng chung cho môn khác, hãy đề nghị quản trị viên liên kết bản đã có.",
  FILE_PENDING: "Tệp này đang chờ duyệt. Bạn không cần gửi lại.",
  FILE_DUPLICATE: "Tệp này đã có trong hệ thống và không thể gửi lại.",
  UPLOAD: "Lượt tải lên này đã hết hạn. Chọn lại tệp và gửi từ đầu.",
  UPLOAD_MISSING: "Chưa thấy tệp vừa tải lên. Chọn lại tệp rồi gửi lại nhé.",
  R2_UPLOAD_FAILED: "Chưa tải được tệp lên. Kiểm tra mạng rồi gửi lại.",
  UPLOAD_TIMEOUT: "Kết nối quá lâu. Kiểm tra mạng rồi thử gửi lại.",
  ALREADY_CONFIRMED: `Tài liệu này đã được gửi rồi. ${reload}`,
  DAILY_UPLOAD_LIMIT: "Bạn đã hết lượt tải lên hôm nay. Quay lại vào ngày mai.",
  ACCOUNT_STORAGE_LIMIT:
    "Bạn đã dùng hết dung lượng. Xóa bớt tài liệu cũ rồi gửi lại.",
  STORAGE_FULL:
    "Kho đang hết chỗ nên chưa nhận thêm tệp. Bạn quay lại sau nhé.",
  RESUBMIT_CONFLICT: `Tài liệu này không gửi lại được nữa. ${reload}`,
  AVATAR: "Không tìm thấy ảnh đại diện.",
  AVATAR_TICKET: "Lượt đổi ảnh đã hết hạn. Chọn lại ảnh rồi thử lại.",
  AVATAR_TICKET_USED: "Ảnh này đã được lưu rồi. Tải lại trang để xem.",
  ANNOUNCEMENT: `Không tìm thấy thông báo này. ${reload}`,
  ANNOUNCEMENT_TICKET:
    "Tệp tải lên đã quá lâu nên hết hạn. Bấm lưu lại lần nữa.",
  ANNOUNCEMENT_STORAGE_FULL:
    "Ảnh và video thông báo đã dùng hết chỗ. Xóa bớt thông báo cũ rồi thử lại.",
  FEEDBACK: `Không tìm thấy thư này. ${reload}`,
  FEEDBACK_LIMIT: "Bạn đã gửi 10 góp ý trong 24 giờ qua. Mai gửi tiếp nhé.",
  FEEDBACK_TICKET: "Ảnh tải lên đã quá lâu nên hết hạn. Bấm gửi lại lần nữa.",
  FEEDBACK_STORAGE_FULL:
    "Kho ảnh góp ý đang hết chỗ. Bạn bỏ ảnh ra rồi gửi lại nhé.",
  VIDEO: "Tệp này không phải video MP4 hoặc WebM. Chọn video khác.",
  DISPUTE: "Không tìm thấy hồ sơ này trong tài khoản của bạn.",
  TAKEDOWN: `Không tìm thấy hồ sơ gỡ bỏ này. ${reload}`,
  TAKEDOWN_CONFLICT: `Hồ sơ vừa đổi trạng thái. ${reload}`,
  COUNTER_OPEN: "Chưa hết hạn phản đối nên chưa gỡ hẳn được. Chờ hết hạn nhé.",
  COUNTER_CLOSED: "Hồ sơ này không còn nhận phản đối. Tải lại trang để xem.",
  REJECTION_REASON_REQUIRED: "Ghi lý do không nhận phản đối rồi gửi lại.",
  REPORT_CONFLICT: `Báo cáo này đã được xử lý. ${reload}`,
  REVIEW_CONFLICT: `Tài liệu vừa đổi trạng thái. ${reload}`,
  ADMIN_TARGET: "Không khóa hay cảnh cáo được quản trị viên khác.",
  SELF_LOCK: "Bạn không tự khóa tài khoản của mình được.",
  INVALID_UNLOCK_AT: "Ngày mở khóa phải sau hôm nay. Chọn lại ngày nhé.",
};

function getStatusMessage(status: number): string {
  if (status === 401) return signInAgain;
  if (status === 403) return messages.ACCESS_DENIED;
  if (status === 404) return "Không tìm thấy nội dung này. Tải lại trang nhé.";
  if (status === 409) return `Nội dung vừa thay đổi. ${reload}`;
  if (status === 415) {
    return "Nội dung tệp không khớp với loại tệp. Chọn tệp khác rồi gửi lại.";
  }
  if (status === 413) return "Tệp quá lớn. Chọn tệp nhỏ hơn rồi gửi lại.";
  if (status === 429) return messages.RATE_LIMIT;
  if (status >= 400 && status < 500) return messages.INVALID_INPUT;
  return "VNUDocs đang gặp lỗi. Chờ một lát rồi thử lại.";
}

/** Nơi duy nhất đổi lỗi thành câu tiếng Việt nói rõ cần làm gì. */
export function getErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return getStatusMessage(500);
  return Object.hasOwn(messages, error.code)
    ? messages[error.code]
    : getStatusMessage(error.status);
}
