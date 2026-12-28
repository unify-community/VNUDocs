"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { focusField } from "@/components/focus-field";
import { DialogActions } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import { ADMIN_TEXT_MAX, getCounterRejectionError } from "@/lib/admin-forms";

/** Lý do bác phản đối, bắt buộc trước khi gỡ hẳn. */
export function CounterRejectionForm({
  isPending,
  onReject,
  onCancel,
}: {
  isPending: boolean;
  onReject: (reason: string) => void;
  onCancel: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [reason, setReason] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const error = getCounterRejectionError(reason);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (error === undefined) onReject(reason);
    else focusField(formRef.current, "reason", () => setHasSubmitted(true));
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit}>
      <VStack gap={5}>
        <Text as="p">
          Chỉ làm khi phản đối không hợp lệ. Tài liệu biến mất với mọi người,
          điểm của nó bị trừ hết và không khôi phục được.
        </Text>
        <div data-field="reason">
          <TextArea
            aria-required
            label="Vì sao phản đối không hợp lệ"
            description="Người đăng đọc được lý do này. Không ghi thông tin cá nhân."
            rows={4}
            maxLength={ADMIN_TEXT_MAX}
            value={reason}
            onChange={setReason}
            status={toStatus(hasSubmitted ? error : undefined)}
          />
        </div>
        <DialogActions
          type="submit"
          isPending={isPending}
          variant="destructive"
          confirmLabel="Gỡ hẳn"
          cancelLabel="Hủy"
          onCancel={onCancel}
        />
      </VStack>
    </form>
  );
}
