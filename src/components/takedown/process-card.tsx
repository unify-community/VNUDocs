import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";

const steps = [
  ["Bạn gửi hồ sơ", "Không cần tài khoản."],
  [
    "Tạm ẩn trong 72 giờ",
    "Tính từ lúc hồ sơ đủ. Người đăng nhận được chứng cứ của bạn.",
  ],
  ["Người đăng có 10 ngày làm việc", "Họ có thể gửi phản đối kèm chứng cứ."],
  [
    "Kết quả",
    "Không phản đối thì gỡ hẳn. Có phản đối hợp lệ thì tài liệu được khôi phục.",
  ],
] as const;

/** Tóm tắt mục 4 của Chính sách gỡ bỏ. */
export function ProcessCard() {
  return (
    <section className="upload-limits">
      <Heading level={2} className="upload-heading">
        Sau khi bạn gửi
      </Heading>
      <ol className="process-steps">
        {steps.map(([title, detail], index) => (
          <li key={title}>
            <span aria-hidden className="process-number">
              {index + 1}
            </span>
            <div>
              <Text as="p" display="block" weight="semibold">
                {title}
              </Text>
              <Text as="p" display="block">
                {detail}
              </Text>
            </div>
          </li>
        ))}
      </ol>
      <Text as="p" display="block" className="upload-retention">
        Việc khẩn cấp thì tài liệu được ẩn ngay sau khi kiểm tra, không qua bước
        phản đối.
      </Text>
      <Text as="p" display="block" className="upload-retention">
        Yêu cầu hợp lệ của cơ quan nhà nước thì tài liệu bị gỡ hẳn trong 24 giờ
        từ lúc nhận, không chờ phản đối.
      </Text>
      <Link
        href="/takedown-policy"
        type="inherit"
        color="inherit"
        weight="semibold"
        hasUnderline
        className="legal-action"
      >
        Đọc Chính sách gỡ bỏ
      </Link>
    </section>
  );
}
