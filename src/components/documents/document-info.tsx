import { Avatar } from "@astryxdesign/core/Avatar";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { Logo } from "@/components/site/logo";
import { UserAvatar } from "@/components/user-avatar";
import type { DocumentView, PublicProfile } from "@/lib/data";
import { formatDate } from "@/lib/format";
import {
  deletedUserLabel,
  officialUserLabel,
  schoolCodes,
  schoolLabels,
} from "@/lib/labels";

function getFacts({
  course,
  studyTerm,
  approvedAt,
}: DocumentView): [term: string, detail: string][] {
  const facts: [string, string | null][] = [
    ["Môn học", course.code],
    ["Trường", schoolCodes[course.school]],
    ["Kỳ học", studyTerm ?? "Chưa ghi"],
    ["Ngày duyệt", approvedAt && formatDate(approvedAt)],
  ];
  return facts.filter((fact): fact is [string, string] => fact[1] !== null);
}

export function DocumentInfo({
  document,
  uploader,
}: {
  document: DocumentView;
  /** null khi ẩn danh hoặc đã xóa tài khoản. */
  uploader: PublicProfile | null;
}) {
  // Nickname không có dấu cách nên không ai tự đặt được tên này.
  const isOfficial =
    document.uploaderId === null &&
    document.uploaderNickname === officialUserLabel;
  return (
    <section aria-label="Thông tin tài liệu" className="side-card">
      <DocumentTypeTag type={document.type} />
      <dl className="fact-list mt-3.5">
        {getFacts(document).map(([term, detail]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <div className="uploader">
        {isOfficial ? (
          <span aria-hidden className="official-avatar">
            <Logo />
          </span>
        ) : uploader === null ? (
          <Avatar size={48} tooltip={false} aria-hidden />
        ) : (
          <UserAvatar
            {...uploader}
            userId={uploader.id}
            size={48}
            isDecorative
          />
        )}
        <div className="min-w-0">
          <Text
            as="p"
            display="block"
            weight="semibold"
            className="wrap-anywhere"
          >
            {uploader?.nickname ??
              (document.uploaderId === null
                ? document.uploaderNickname
                : null) ??
              deletedUserLabel}
          </Text>
          <Text as="p" display="block" color="secondary">
            {uploader === null
              ? "Người đăng"
              : `Người đăng, ${schoolLabels[uploader.school]}`}
          </Text>
        </div>
      </div>
    </section>
  );
}
