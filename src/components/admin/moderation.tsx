"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { useToast } from "@astryxdesign/core/Toast";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentViewer } from "@/components/documents/document-viewer";
import { focusField } from "@/components/focus-field";
import { toStatus } from "@/components/to-status";
import { needsEvidenceCheck } from "@/lib/admin-forms";
import type { DocumentView } from "@/lib/data";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { deletedUserLabel, documentTypeLabels } from "@/lib/labels";
import {
  approveDocument,
  rejectDocument,
} from "@/lib/session/document-changes";
import { APPROVED_DOCUMENT_POINTS } from "@/lib/scoring";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { useAdminData } from "./admin-data";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { focusSoon } from "./focus-soon";
import { RejectForm } from "./reject-form";

const EVIDENCE = "Bằng chứng cho phép công khai rõ ràng";
const checks = [
  "Đọc được, đúng môn và đúng loại",
  EVIDENCE,
  "Không có đề bảo mật, sách bản quyền",
  "Không lộ thông tin cá nhân",
];

const selectDocument = (id: string | undefined, mode: "push" | "replace") =>
  writeSearch(buildSearch({ document: id }), mode);

function Checklist({
  document,
  onApprove,
  onReject,
}: {
  document: DocumentView;
  onApprove: () => void;
  onReject: () => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const [checked, setChecked] = useState<readonly string[]>([]);
  const [hasTried, setHasTried] = useState(false);
  const isMissing =
    needsEvidenceCheck(document.type) && !checked.includes(EVIDENCE);

  const approve = () => {
    if (isMissing) {
      focusField(cardRef.current, "evidence", () => setHasTried(true));
      return;
    }
    onApprove();
  };

  return (
    <section
      ref={cardRef}
      aria-labelledby="admin-checks"
      className="admin-card admin-checks"
    >
      <Heading level={3} id="admin-checks" className="admin-card-title">
        Trước khi duyệt
      </Heading>
      <div className="setup-consents">
        {checks.map((label) => {
          const isEvidence = label === EVIDENCE;
          return (
            <div key={label} data-field={isEvidence ? "evidence" : undefined}>
              <CheckboxInput
                aria-required={isEvidence && needsEvidenceCheck(document.type)}
                label={label}
                description={
                  isEvidence && needsEvidenceCheck(document.type)
                    ? `Bắt buộc với ${documentTypeLabels[document.type].toLowerCase()}.`
                    : undefined
                }
                value={checked.includes(label)}
                onChange={(isChecked) =>
                  setChecked(
                    isChecked
                      ? [...checked, label]
                      : checked.filter((item) => item !== label),
                  )
                }
                status={toStatus(
                  isEvidence && hasTried && isMissing
                    ? "Tick xác nhận bằng chứng thì mới duyệt được."
                    : undefined,
                )}
              />
            </div>
          );
        })}
      </div>
      <Button
        variant="primary"
        size="lg"
        label={`Duyệt, cộng ${APPROVED_DOCUMENT_POINTS} điểm`}
        onClick={approve}
      />
      <Button
        variant="caution"
        size="lg"
        label="Từ chối"
        aria-haspopup="dialog"
        onClick={onReject}
      />
    </section>
  );
}

/** Phải nằm trong Suspense. */
export function Moderation() {
  const { pendingDocuments } = useAdminData();
  const selectedId = useSearchParams().get("document");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dialog = useDialogTarget<DocumentView>();
  const showToast = useToast();
  const focusHeading = () => focusSoon(() => headingRef.current);

  const selected =
    pendingDocuments.find(({ id }) => id === selectedId) ?? pendingDocuments[0];

  /** Chuyển sang bài kế, hết phía sau thì về bài đầu. */
  const finish = (document: DocumentView, message: string) => {
    const index = pendingDocuments.findIndex(({ id }) => id === document.id);
    const rest = pendingDocuments.filter(({ id }) => id !== document.id);
    selectDocument((rest[index] ?? rest[0])?.id, "replace");
    showToast({ body: `${message} “${stripSamplePrefix(document.title)}”` });
    // Tiêu đề bài kế nhận focus nên trình đọc màn hình đọc luôn tên bài đó.
    focusHeading();
  };

  return (
    <>
      <AdminHeader title="Duyệt bài" />
      {selected === undefined ? (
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
            <DocumentViewer
              key={selected.id}
              document={{
                title: selected.title,
                type: selected.type,
                format: selected.format,
                courseName: selected.course.name,
              }}
              pageCount={selected.pageCount}
            />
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
                  ["Bằng chứng được phép", "Chưa có dữ liệu bằng chứng"],
                ].map(([term, detail]) => (
                  <div key={term}>
                    <dt>{term}</dt>
                    <dd>{detail}</dd>
                  </div>
                ))}
              </dl>
            </section>
            <Checklist
              key={selected.id}
              document={selected}
              onApprove={() => {
                approveDocument(selected.id);
                finish(selected, "Đã duyệt");
              }}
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
          onReject={(reason) => {
            dialog.close();
            if (dialog.target === null) return;
            rejectDocument(dialog.target.id, reason);
            finish(dialog.target, "Đã từ chối");
          }}
        />
      </AdminDialog>
    </>
  );
}
