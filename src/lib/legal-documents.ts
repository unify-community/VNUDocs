import { readFileSync } from "node:fs";
import path from "node:path";
import { parseLegalText, type LegalText } from "./legal-text";

export interface LegalPage {
  href: string;
  label: string;
  file: string;
  /** Mô tả cho máy tìm kiếm và khi chia sẻ link, không hiện trên trang. */
  summary: string;
}

export const legalPages = {
  terms: {
    href: "/terms",
    label: "Điều khoản sử dụng",
    file: "terms.md",
    summary:
      "Xem và tải thì không cần tài khoản. Tài liệu được tổng hợp từ nhiều nguồn; VNUDocs chỉ là bên đứng giữa, người đăng tự chịu trách nhiệm và tự xử lý nếu tài liệu có vấn đề. Vi phạm có thể bị khóa tài khoản; bị khóa vì lý do ngoài tài liệu thì bài đã duyệt vẫn được giữ lại.",
  },
  privacy: {
    href: "/privacy",
    label: "Chính sách bảo mật",
    file: "privacy.md",
    summary:
      "VNUDocs chỉ lấy dữ liệu cần để chạy trang, không bán và không dùng để quảng cáo. Bạn có thể xem, sửa, xóa tài khoản hoặc rút lại sự đồng ý trong Cài đặt."
  },
  guidelines: {
    href: "/guidelines",
    label: "Quy tắc cộng đồng",
    file: "guidelines.md",
    summary:
      "Đăng bài bạn tự viết, hoặc tài liệu đã được phép chia sẻ công khai. Đề thi cần giảng viên hoặc trường cho phép. Không nhận slide thuộc sở hữu của giảng viên, tài liệu do AI tạo ra, đề bảo mật hay thông tin của người khác.",
  },
  takedown: {
    href: "/takedown-policy",
    label: "Chính sách gỡ bỏ",
    file: "takedown.md",
    summary:
      "Ai cũng gửi yêu cầu gỡ được, không cần tài khoản. Yêu cầu bản quyền hợp lệ thì tài liệu bị tạm ẩn, và người đăng có 10 ngày làm việc để phản đối.",
  },
} as const satisfies Record<string, LegalPage>;

export type LegalPageId = keyof typeof legalPages;

/** Đọc đồng bộ để Next dựng sẵn trang lúc build. */
export const readLegalSource = (id: LegalPageId): string =>
  readFileSync(
    path.join(process.cwd(), "docs", "legal", legalPages[id].file),
    "utf8",
  );

export const readLegalText = (id: LegalPageId): LegalText =>
  parseLegalText(readLegalSource(id));
