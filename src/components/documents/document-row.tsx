import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import type { DocumentView } from "@/lib/data";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { deletedUserLabel } from "@/lib/labels";
import { DownloadButton } from "./download-button";

function getSourceText({
  lecturer,
  studyTerm,
}: Pick<DocumentView, "lecturer" | "studyTerm">): string {
  const parts = [lecturer, studyTerm].filter((part) => part !== null);
  return parts.join(", ") || "Chưa ghi giảng viên và kỳ học";
}

function getUploadText({
  uploaderNickname,
  approvedAt,
  uploadedAt,
}: Pick<
  DocumentView,
  "uploaderNickname" | "approvedAt" | "uploadedAt"
>): string {
  const date = formatDate(approvedAt ?? uploadedAt);
  // Có chữ "đăng" để ngày không bị hiểu thành ngày xóa tài khoản.
  return uploaderNickname === null
    ? `${deletedUserLabel}, đăng ${date}`
    : `Đăng bởi ${uploaderNickname} ngày ${date}`;
}

/** Một tài liệu trong danh sách. Nơi dùng ghi chung một lần "Dữ liệu mẫu". */
export function DocumentRow({
  document,
  hasCourse = false,
}: {
  document: DocumentView;
  /** Bật ở danh sách gồm nhiều môn. */
  hasCourse?: boolean;
}) {
  const { id, title, type, course, upvotes, downvotes } = document;
  return (
    <article className="document-row">
      <DocumentIllustration name={type} className="document-picture" />
      <div className="document-body">
        <div className="document-heading">
          <DocumentTypeTag type={type} />
          <Heading level={3} className="document-title">
            <Link href={`/documents/${id}`} type="inherit" color="inherit">
              {stripSamplePrefix(title)}
            </Link>
          </Heading>
        </div>
        <div className="document-details">
          {hasCourse && (
            <Text as="p" display="block" weight="medium">
              {course.name}
            </Text>
          )}
          <Text as="p" display="block">
            {getSourceText(document)}
          </Text>
          <Text
            as="p"
            display="block"
            color="secondary"
            className="document-meta"
          >
            {getUploadText(document)}
          </Text>
        </div>
      </div>
      <div className="document-votes">
        <span>
          <Icon icon="arrowUp" size="md" color="inherit" />
          {upvotes}
          <VisuallyHidden> upvote</VisuallyHidden>
        </span>
        <span>
          <Icon icon="arrowDown" size="md" color="inherit" />
          {downvotes}
          <VisuallyHidden> downvote</VisuallyHidden>
        </span>
      </div>
      <DownloadButton
        document={document}
        courseName={hasCourse ? course.name : undefined}
      />
    </article>
  );
}
