import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { CONTACT_EMAIL } from "@/lib/legal";

/** Cách dự phòng khi máy chủ không nhận được biểu mẫu. */
export function EmailFallback() {
  const subject = encodeURIComponent("Yêu cầu gỡ bỏ tài liệu");
  return (
    <Text as="p" display="block" className="mt-2">
      Nếu vẫn chưa gửi được, bạn gửi hồ sơ tới{" "}
      <Link
        href={`mailto:${CONTACT_EMAIL}?subject=${subject}`}
        hasUnderline
        className="wrap-anywhere"
      >
        {CONTACT_EMAIL}
      </Link>
      . Ban quản trị nhận và xử lý như nhau.
    </Text>
  );
}
