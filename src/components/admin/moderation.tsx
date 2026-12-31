"use client";

import type { ApprovalChecks } from "@/lib/admin-api";
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { useToast } from "@astryxdesign/core/Toast";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentViewer } from "@/components/documents/document-viewer";
import type { DocumentView } from "@/lib/data";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { deletedUserLabel, documentTypeLabels } from "@/lib/labels";
import { APPROVED_DOCUMENT_POINTS } from "@/lib/scoring";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { LoadMore } from "@/components/load-more";
import { usePendingDocuments } from "./admin-data";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { RestoreDocuments } from "./restore-documents";
import { focusSoon } from "./focus-soon";
import { ListLoading } from "./list-loading";
import { Comparison } from "./comparison";
import { RejectForm } from "./reject-form";
import { useAdminTask } from "./use-admin-task";

const checks = [
  ["readable", "Đọc được, đúng môn và đúng loại"],
  [
    "allowed",
    "Không có đề bảo mật hoặc đang thi, sách bản quyền, slide của giảng viên hay tài liệu do AI tạo",
  ],
  ["privacy", "Không lộ thông tin cá nhân"],
] as const;

const selectDocument = (id: string | undefined, mode: "push" | "replace") =>
  writeSearch(buildSearch({ document: id }), mode);

function Checklist({
  isBusy,
  onApprove,
  onReject,
}: {
  isBusy: boolean;
  onApprove: (checks: ApprovalChecks) => void;
  onReject: () => void;
}) {
  const [checked, setChecked] = useState<Partial<ApprovalChecks>>({});
  const { readable, allowed, privacy } = checked;
  const complete = readable && allowed && privacy;

  return (
    <section aria-labelledby="admin-checks" className="admin-card admin-checks">
      <Heading
        level={3}
        id="admin-checks"
        tabIndex={-1}
        className="admin-card-title"
      >
        Trước khi duyệt
      </Heading>
      <div className="setup-consents">
        {checks.map(([key, label]) => (
          <CheckboxInput
            key={key}
            label={label}
            value={checked[key] ?? false}
            onChange={(value) =>
              setChecked((prev) => ({ ...prev, [key]: value || undefined }))
            }
          />
        ))}
      </div>
      <Button
        variant="primary"
        size="lg"
        label={`Duyệt, cộng ${APPROVED_DOCUMENT_POINTS} điểm`}
        isLoading={isBusy}
        isDisabled={isBusy || !complete}
        onClick={() => {
          if (complete) onApprove({ readable, allowed, privacy });
        }}
      />
      <Button
        variant="caution"
        size="lg"
        label="Từ chối"
        aria-haspopup="dialog"
        isDisabled={isBusy}
        onClick={onReject}
      />
    </section>
  );
}

/** Phải nằm trong Suspense. */
export function Moderation() {
  const [comparing, setComparing] = useState<string | null>(null);
  const selectedId = useSearchParams().get("document");
  const { list, approve, reject } = usePendingDocuments(selectedId);
  const pendingDocuments = list.items;
  const { isBusy, run } = useAdminTask();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialog = useDialogTarget<DocumentView>();
  const showToast = useToast();
  const focusHeading = () => focusSoon(() => headingRef.current);

  const selected =
    pendingDocuments.find(({ id }) => id === selectedId) ?? pendingDocuments[0];

  /** Xong thì chuyển sang bài kế, hết phía sau thì về bài đầu. */
  const finish = async (
    document: DocumentView,
    message: string,
    task: () => Promise<void>,
  ) => {
    const isDone = await run(task, () => {
      dialog.close();
      list.reload();
    });
    if (!isDone) return;
    dialog.close();
    const index = pendingDocuments.findIndex(({ id }) => id === document.id);
    const rest = pendingDocuments.filter(({ id }) => id !== document.id);
    selectDocument((rest[index] ?? rest[0])?.id, "replace");
    showToast({ body: `${message} “${stripSamplePrefix(document.title)}”` });
    // Tiêu đề bài kế nhận focus nên trình đọc màn hình đọc luôn tên bài đó.
    focusHeading();
  };

  return (
    <>
      <AdminHeader title="Duyệt bài">
        <RestoreDocuments />
      </AdminHeader>
      {list.isLoading || list.error !== null ? (
        <ListLoading
          error={list.isLoading ? null : list.error}
          onRetry={list.reload}
        />
      ) : selected === undefined ? (
        <div className="admin-card">
          <Heading
            ref={headingRef}
            level={2}
            tabIndex={-1}
            className="admin-card-title outline-none"
          >
            Hết tài liệu chờ duyệt
          </Heading>
          <EmptyState
            headingLevel={3}
            title="Không còn bài nào"
            description="Bài mới gửi sẽ hiện ở đây, gửi trước thì đứng trước."
            actions={<Button size="lg" label="Về tổng quan" href="/admin" />}
          />
        </div>
      ) : (
        <div className="moderation-grid">
          <nav aria-label="Tài liệu chờ duyệt">
            <ol className="admin-picks">
              {pendingDocuments.map((document) => (
                <li key={document.id}>
                  <button
                    type="button"
                    aria-current={document.id === selected.id || undefined}
                    onClick={() => {
                      selectDocument(document.id, "push");
                      focusHeading();
                    }}
                    className="admin-pick"
                  >
                    <DocumentTypeTag type={document.type} />
                    <span className="admin-pick-title">
                      {stripSamplePrefix(document.title)}
                    </span>
                    <span className="admin-pick-detail">
                      {document.uploaderNickname ?? deletedUserLabel},{" "}
                      {formatDate(document.uploadedAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <LoadMore list={list} label="Xem thêm bài chờ duyệt" />
          </nav>
          <div className="moderation-document">
            <Heading
              ref={headingRef}
              level={2}
              tabIndex={-1}
              className="admin-document-title"
            >
              {stripSamplePrefix(selected.title)}
            </Heading>
            {comparing !== selected.id && (
              <DocumentViewer key={selected.id} document={selected} />
            )}
          </div>
          <div className="moderation-side">
            <section aria-label="Thông tin tài liệu" className="admin-card">
              <dl className="fact-list">
                {[
                  [
                    "Môn học",
                    `${selected.course.name} (${selected.course.code})`,
                  ],
                  ["Loại", documentTypeLabels[selected.type]],
                  ["Kỳ học", selected.studyTerm ?? "Chưa ghi"],
                  ["Người đăng", selected.uploaderNickname ?? deletedUserLabel],
                  ["Ngày gửi", formatDate(selected.uploadedAt)],
                ].map(([term, detail]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{detail}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <Comparison
              key={"compare-" + selected.id}
              source={selected}
              busy={isBusy}
              onToggle={(open) => setComparing(open ? selected.id : null)}
              onReview={() =>
                focusSoon(() => document.getElementById("admin-checks"))
              }
              onReject={() => dialog.open(selected)}
            />
            <Checklist
              key={"checks-" + selected.id}
              isBusy={isBusy}
              onApprove={(checks) =>
                void finish(selected, "Đã duyệt", () =>
                  approve(selected.id, checks),
                )
              }
              onReject={() => dialog.open(selected)}
            />
          </div>
        </div>
      )}
      <AdminDialog
        title="Từ chối tài liệu"
        isOpen={dialog.isOpen}
        onClose={dialog.close}
      >
        <RejectForm
          key={dialog.attempt}
          onCancel={dialog.close}
          isPending={isBusy}
          onReject={(reason) => {
            const { target } = dialog;
            if (target === null) return;
            void finish(target, "Đã từ chối", () => reject(target.id, reason));
          }}
        />
      </AdminDialog>
    </>
  );
}
