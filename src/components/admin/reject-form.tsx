"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { focusField } from "@/components/focus-field";
import { DialogActions } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import {
  formatRejection,
  getRejectionErrors,
  REJECTION_DETAILS_MAX,
  rejectionReasons,
  type RejectionDraft,
} from "@/lib/admin-forms";

export function RejectForm({
  isPending,
  onReject,
  onCancel,
}: {
  isPending: boolean;
  onReject: (reason: string) => void;
  onCancel: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<RejectionDraft>({
    reason: null,
    details: "",
  });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const errors = getRejectionErrors(draft);
  const shown = hasSubmitted ? errors : {};

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const firstError = errors.reason
      ? "reason"
      : errors.details
        ? "details"
        : null;
    if (firstError === null) onReject(formatRejection(draft));
    else focusField(formRef.current, firstError, () => setHasSubmitted(true));
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit}>
      <VStack gap={5}>
        <Text as="p">
          Người đăng thấy lý do này và có 30 ngày để sửa rồi gửi lại.
        </Text>
        <div data-field="reason">
          <RadioList
            aria-required
            label="Lý do"
            value={draft.reason ?? ""}
            onChange={(value) =>
              setDraft({
                ...draft,
                reason: rejectionReasons.find((item) => item === value) ?? null,
              })
            }
            status={toStatus(shown.reason)}
            controlClassName="report-reasons"
          >
            {rejectionReasons.map((reason) => (
              <RadioListItem
                key={reason}
                value={reason}
                label={reason}
                className="report-reason"
              />
            ))}
          </RadioList>
        </div>
        <div data-field="details">
          <TextArea
            aria-required
            label="Nói rõ hơn"
            placeholder="Trang nào, cần sửa gì?"
            rows={3}
            maxLength={REJECTION_DETAILS_MAX}
            value={draft.details}
            onChange={(details) => setDraft({ ...draft, details })}
            status={toStatus(shown.details)}
          />
        </div>
        <DialogActions
          type="submit"
          isPending={isPending}
          variant="caution"
          confirmLabel="Từ chối"
          cancelLabel="Hủy"
          onCancel={onCancel}
        />
      </VStack>
    </form>
  );
}
