import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import type { Contribution, DocumentView } from "@/lib/data";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { documentStatusLabels, documentTypeLabels } from "@/lib/labels";

function getFileNote(daysUntilDeletion: number | null): string | null {
  if (daysUntilDeletion === null) return null;
  return daysUntilDeletion === 0
    ? "Tệp đã bị xóa, bạn cần chọn tệp mới khi gửi lại."
    : `Tệp sẽ bị xóa sau ${daysUntilDeletion} ngày.`;
}

/** Một tài liệu đã góp, kèm trạng thái và việc làm được ở trạng thái đó. */
export function ContributionRow({
  contribution,
  onDelete,
}: {
  contribution: Contribution;
  onDelete: (document: DocumentView) => void;
}) {
  const { document, daysUntilDeletion, isDisputed, disputeId } = contribution;
  const { id, title, type, status, uploadedAt, rejectionReason } = document;
  const name = stripSamplePrefix(title);

  return (
    <article className="library-row">
      <div className="min-w-0">
        <p className="library-meta">
          <span data-status={status} className="library-status">
            {documentStatusLabels[status]}
          </span>
          <Text color="secondary">
            {documentTypeLabels[type]}, gửi ngày {formatDate(uploadedAt)}
          </Text>
        </p>
        <Heading level={2} className="document-title">
          {status === "published" ? (
            <Link href={`/documents/${id}`} type="inherit" color="inherit">
              {name}
            </Link>
          ) : (
            name
          )}
        </Heading>
        {status === "rejected" && (
          <p data-status={status} className="library-note">
            {rejectionReason !== null && (
              <>
                <strong>Lý do:</strong>{" "}
                {stripSamplePrefix(rejectionReason)}{" "}
              </>
            )}
            {getFileNote(daysUntilDeletion)}
          </p>
        )}
        {isDisputed && (
          <p className="library-note">
            Có người yêu cầu gỡ tài liệu này. Chưa xóa được khi hồ sơ còn mở.
          </p>
        )}
        {status === "removed" && (
          <p className="library-note">
            Tài liệu đã bị gỡ theo yêu cầu hoặc do vi phạm quy tắc, không còn
            tính điểm.
          </p>
        )}
      </div>
      <div className="library-actions">
        {status === "rejected" && (
          <Button
            variant="primary"
            size="lg"
            label="Sửa và gửi lại"
            aria-label={`Sửa và gửi lại ${name}`}
            href={`/upload?edit=${encodeURIComponent(id)}`}
          />
        )}
        {disputeId !== null && (
          <Button
            size="lg"
            label="Xem hồ sơ"
            aria-label={`Xem hồ sơ của ${name}`}
            href={`/library/disputes/${encodeURIComponent(disputeId)}`}
          />
        )}
        {!isDisputed && status !== "removed" && (
          <Button
            variant="ghost"
            size="lg"
            label="Xóa"
            aria-label={`Xóa ${name}`}
            aria-haspopup="dialog"
            onClick={() => onDelete(document)}
          />
        )}
      </div>
    </article>
  );
}
