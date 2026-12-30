"use client";

import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@astryxdesign/core/Link";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { LoadError } from "@/components/load-error";
import type { UserDocument } from "@/lib/admin-api";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { documentStatusLabels, documentTypeLabels } from "@/lib/labels";
import { isMockMode } from "@/lib/session/mock-mode";
import { useUserDocuments } from "@/lib/session/user-documents";
import type { DocumentStatus } from "@/lib/types";
import { AdminDialog } from "./admin-dialog";

/** Người có nút "Tài liệu", ở bảng xếp hạng hoặc trang tài khoản. */
export interface DocumentOwner {
  id: string;
  nickname: string;
}

const statusTones: Partial<Record<DocumentStatus, string>> = {
  published: "live",
  pending: "near",
  rejected: "urgent",
  hidden: "urgent",
  removed: "overdue",
};

const counts = [
  { key: "upvotes", label: "Upvote" },
  { key: "downvotes", label: "Downvote" },
  { key: "downloads", label: "Lượt tải" },
  { key: "bookmarks", label: "Lượt lưu" },
] as const satisfies readonly { key: keyof UserDocument; label: string }[];
type Counts = Pick<UserDocument, (typeof counts)[number]["key"]>;

function CountList({ values }: { values: Counts }) {
  return (
    <dl className="user-document-counts">
      {counts.map(({ key, label }) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd>{values[key].toLocaleString("vi-VN")}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Bài đã duyệt có trang riêng, bài chờ duyệt mở ở trang duyệt. */
function getHref({ id, status }: UserDocument): string | null {
  if (status === "published") return `/documents/${encodeURIComponent(id)}`;
  if (status === "pending")
    return `/admin/moderation?document=${encodeURIComponent(id)}`;
  return null;
}

function DocumentItem({ document }: { document: UserDocument }) {
  const { title, type, status, courseName, uploadedAt } = document;
  const name = stripSamplePrefix(title);
  const href = getHref(document);
  return (
    <li className="admin-row user-document">
      <div>
        <Text as="p" display="block" weight="semibold">
          {href === null ? (
            name
          ) : (
            <Link href={href} type="inherit" color="inherit">
              {name}
            </Link>
          )}
        </Text>
        <Text as="p" display="block" color="secondary">
          {documentTypeLabels[type]}, {courseName}, gửi ngày{" "}
          {formatDate(uploadedAt)}
        </Text>
      </div>
      <span data-tone={statusTones[status]} className="admin-chip">
        {documentStatusLabels[status]}
      </span>
      <CountList values={document} />
    </li>
  );
}

function UserDocumentList({ userId }: { userId: string }) {
  const documents = useUserDocuments(userId);
  if (documents.status === "loading") return <Spinner label="Đang tải" />;
  if (documents.status === "failed")
    return <LoadError error={documents.error} onRetry={documents.retry} />;
  const items = documents.value;
  if (items.length === 0)
    return (
      <EmptyState
        headingLevel={3}
        title="Chưa có tài liệu nào"
        description="Người này chưa gửi tài liệu, hoặc đã xóa hết."
      />
    );
  const sum = (key: keyof Counts) =>
    items.reduce((total, item) => total + item[key], 0);
  const publishedCount = items.filter(
    ({ status }) => status === "published",
  ).length;
  return (
    <>
      <section className="user-document-total">
        <Text as="p" display="block">
          {items.length} tài liệu, {publishedCount} đã duyệt. Tính mọi kỳ.
          {isMockMode && " Dữ liệu mẫu, không có lượt tải."}
        </Text>
        <CountList
          values={{
            upvotes: sum("upvotes"),
            downvotes: sum("downvotes"),
            downloads: sum("downloads"),
            bookmarks: sum("bookmarks"),
          }}
        />
      </section>
      <ul className="admin-rows long-list user-document-list">
        {items.map((document) => (
          <DocumentItem key={document.id} document={document} />
        ))}
      </ul>
    </>
  );
}

/** Tài liệu một người đã gửi, kèm số liệu. Chỉ quản trị viên mở được. */
export default function UserDocumentsDialog({
  owner,
  isOpen,
  onClose,
}: {
  owner: DocumentOwner;
  isOpen: boolean;
  onClose: () => void;
}) {
  return (
    <AdminDialog
      title={`Tài liệu của ${owner.nickname}`}
      isOpen={isOpen}
      onClose={onClose}
      width={720}
    >
      <UserDocumentList key={owner.id} userId={owner.id} />
    </AdminDialog>
  );
}
