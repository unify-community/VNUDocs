import { readFileSync } from "node:fs";
import path from "node:path";
import { parseLegalText, type LegalText } from "./legal-text";

export interface LegalPage {
  href: string;
  label: string;
  file: string;
  /** Chỉ để đọc nhanh, không thay văn bản. */
  summary: string;
}

export const legalPages = {
  terms: {
    href: "/terms",
    label: "Điều khoản sử dụng",
    file: "terms.md",
    summary:
      "Xem và tải thì không cần tài khoản. Đăng tài liệu thì bạn phải có quyền chia sẻ, và tài liệu sẽ mở cho mọi người. Vi phạm có thể bị khóa tài khoản.",
  },
  privacy: {
    href: "/privacy",
    label: "Chính sách bảo mật",
    file: "privacy.md",
    summary:
      "VNUDocs chỉ lấy dữ liệu cần để chạy trang, không bán và không dùng để quảng cáo. Bạn xem, sửa, rút đồng ý hoặc xóa tài khoản được trong Cài đặt.",
  },
  guidelines: {
    href: "/guidelines",
    label: "Quy tắc cộng đồng",
    file: "guidelines.md",
    summary:
      "Đăng bài bạn tự viết, hoặc tài liệu đã được phép chia sẻ công khai. Slide và đề thi cần giảng viên hoặc trường cho phép. Không đăng đề bảo mật hay thông tin của người khác.",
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
