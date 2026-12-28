import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { CONTACT_EMAIL } from "@/lib/legal";

const body = [
  "Loại yêu cầu (bản quyền hoặc khẩn cấp): ",
  "Đường dẫn tài liệu trên VNUDocs: ",
  "Phần vi phạm và vì sao: ",
].join("\r\n");
const mailHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Yêu cầu gỡ bỏ tài liệu")}&body=${encodeURIComponent(body)}`;

/** Theo mục 3 của docs/legal/takedown.md. */
const papers = [
  "Họ tên, địa chỉ, email, số điện thoại và số giấy tờ tùy thân",
  "Giấy ủy quyền, nếu bạn gửi thay chủ sở hữu",
  "Đường dẫn của tài liệu trên VNUDocs",
  "Chứng cứ bạn là chủ sở hữu, và phần nội dung bị dùng",
  "Bản cam kết chịu trách nhiệm về hồ sơ, có chữ ký",
];

/** Thay cho biểu mẫu tới khi máy chủ nhận được hồ sơ. */
export function EmailGuide() {
  return (
    <div className="account-card takedown-form">
      <div>
        <Heading level={2} className="takedown-heading">
          Gửi yêu cầu qua email
        </Heading>
        <Text as="p" display="block" className="mt-1">
          Biểu mẫu trên web chưa mở. Gửi hồ sơ tới{" "}
          <strong className="wrap-anywhere">{CONTACT_EMAIL}</strong>, ban quản
          trị nhận và xử lý như nhau.
        </Text>
      </div>
      <section aria-labelledby="guide-copyright">
        <Heading level={3} id="guide-copyright" className="guide-heading">
          Yêu cầu bản quyền cần đủ
        </Heading>
        <ul className="guide-list">
          {papers.map((paper) => (
            <li key={paper}>{paper}</li>
          ))}
        </ul>
        <Text as="p" display="block" className="mt-3">
          Toàn bộ hồ sơ được chuyển cho người đăng tài liệu.
        </Text>
      </section>
      <section aria-labelledby="guide-urgent">
        <Heading level={3} id="guide-urgent" className="guide-heading">
          Việc khẩn cấp
        </Heading>
        <Text as="p" display="block" className="mt-2">
          Lộ đề thi bảo mật, lộ thông tin cá nhân hay mã độc thì chỉ cần đường
          dẫn và mô tả vi phạm.
        </Text>
      </section>
      <Button
        variant="primary"
        size="lg"
        label="Viết email"
        href={mailHref}
        className="h-13.5 justify-self-start px-7.5 text-lg"
      />
    </div>
  );
}
