"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { DialogContent } from "@/components/site/dialog-content";
import { HStack } from "@astryxdesign/core/HStack";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { useAccountGate } from "@/components/site/use-account-gate";
import { toStatus } from "@/components/to-status";
import { getErrorMessage } from "@/lib/api-error";
import { reportReasonLabels } from "@/lib/labels";
import {
  getReportErrors,
  REPORT_DETAILS_MAX,
  type ReportDraft,
} from "@/lib/report";
import { useDocumentReport } from "@/lib/session/document-reactions";
import type { ReportReason } from "@/lib/types";

const reasons = Object.keys(reportReasonLabels) as ReportReason[];

function ReportForm({
  onSend,
  onCancel,
}: {
  onSend: (draft: ReportDraft) => Promise<void>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<ReportDraft>({
    reason: null,
    details: "",
  });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const reasonRef = useRef<HTMLDivElement>(null);
  const detailsRef = useRef<HTMLTextAreaElement>(null);
  const errors = getReportErrors(draft);
  const shown = hasSubmitted ? errors : {};

  const send = async () => {
    setIsSending(true);
    setProblem("");
    try {
      await onSend(draft);
    } catch (error) {
      // Nội dung vẫn còn trong biểu mẫu để gửi lại.
      setProblem(getErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  };

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (errors.reason === undefined && errors.details === undefined) {
      if (!isSending) void send();
      return;
    }
    // Lỗi phải có trên trang trước khi focus tới, để được đọc cùng tên ô.
    flushSync(() => setHasSubmitted(true));
    if (errors.reason === undefined) detailsRef.current?.focus();
    else reasonRef.current?.querySelector("input")?.focus();
  };

  return (
    <form noValidate onSubmit={handleSubmit}>
      <VStack gap={5}>
        <RadioList
          ref={reasonRef}
          label="Lý do"
          value={draft.reason ?? ""}
          onChange={(value) =>
            setDraft({
              ...draft,
              reason: reasons.find((reason) => reason === value) ?? null,
            })
          }
          status={toStatus(shown.reason)}
          controlClassName="report-reasons"
        >
          {reasons.map((reason) => (
            <RadioListItem
              key={reason}
              value={reason}
              label={reportReasonLabels[reason]}
              className="report-reason"
            />
          ))}
        </RadioList>
        <TextArea
          ref={detailsRef}
          label="Mô tả thêm"
          description={
            draft.reason === "other"
              ? "Bắt buộc với “Lý do khác”."
              : "Không bắt buộc."
          }
          aria-required={draft.reason === "other"}
          placeholder="Trang nào, chỗ nào có vấn đề?"
          rows={3}
          maxLength={REPORT_DETAILS_MAX}
          value={draft.details}
          onChange={(details) => setDraft({ ...draft, details })}
          status={toStatus(shown.details)}
        />
        <p role="alert" className="empty:hidden">
          {problem}
        </p>
        <HStack gap={2} wrap="wrap" className="dialog-actions">
          <Button
            type="submit"
            isLoading={isSending}
            variant="primary"
            size="lg"
            label="Gửi báo cáo"
          />
          <Button size="lg" label="Hủy" onClick={onCancel} />
        </HStack>
      </VStack>
    </form>
  );
}

function ReportSent({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // Nút gửi vừa biến mất, nên phải đưa focus tới chỗ còn lại trong cửa sổ.
  useEffect(() => closeRef.current?.focus(), []);
  return (
    <VStack gap={5}>
      <Text as="p" role="status">
        Ban quản trị sẽ xem lại tài liệu này. Bạn không cần gửi thêm báo cáo.
      </Text>
      <HStack className="dialog-actions">
        <Button
          ref={closeRef}
          variant="primary"
          size="lg"
          label="Đóng"
          onClick={onClose}
        />
      </HStack>
    </VStack>
  );
}

export function ReportButton({ documentId }: { documentId: string }) {
  const { hasReported, sendReport } = useDocumentReport(documentId);
  const [isOpen, setIsOpen] = useState(false);
  const gate = useAccountGate({
    title: "Báo cáo tài liệu này",
    reason:
      "Báo cáo cần tài khoản email VNU. Chưa có tài khoản thì bạn gửi yêu cầu gỡ bỏ, không phải đăng nhập.",
    alternative: {
      label: "Gửi yêu cầu gỡ bỏ",
      href: `/takedown?document=${encodeURIComponent(documentId)}`,
    },
  });
  const close = () => setIsOpen(false);

  return (
    <>
      <Button
        variant="ghost"
        size="lg"
        label={hasReported ? "Đã báo cáo" : "Báo cáo tài liệu này"}
        isDisabled={hasReported}
        aria-haspopup="dialog"
        onClick={() => gate.guard(() => setIsOpen(true))}
        className="report-button"
      />
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        purpose="form"
        width={640}
        maxHeight="var(--card-height)"
        padding={6}
        className="glass glass-dense floating-card"
      >
        <DialogContent
          title={hasReported ? "Đã nhận báo cáo" : "Báo cáo tài liệu"}
          onOpenChange={setIsOpen}
        >
          {hasReported ? (
            <ReportSent onClose={close} />
          ) : (
            <ReportForm onSend={sendReport} onCancel={close} />
          )}
        </DialogContent>
      </Dialog>
      {gate.invite}
    </>
  );
}
