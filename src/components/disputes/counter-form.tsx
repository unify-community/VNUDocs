"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { EvidenceInput } from "@/components/evidence-input";
import { focusField } from "@/components/focus-field";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { IdentityFields } from "@/components/takedown/identity-fields";
import { toStatus } from "@/components/to-status";
import { useLeaveGuard } from "@/components/use-leave-guard";
import { getErrorMessage } from "@/lib/api-error";
import { parseEvidence } from "@/lib/evidence";
import {
  counterFields,
  DESCRIPTION_MAX,
  emptyIdentity,
  getCounterErrors,
  toParty,
  type CounterDraft,
} from "@/lib/takedown-form";
import type { CounterNoticeInput } from "./use-dispute";

/** Hồ sơ phản đối theo mục 4.2 của Chính sách gỡ bỏ. */
export function CounterForm({
  onSend,
}: {
  /** Ném lỗi thì biểu mẫu giữ nguyên để gửi lại. */
  onSend: (notice: CounterNoticeInput) => Promise<void>;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<CounterDraft>({
    ...emptyIdentity,
    statement: "",
    evidence: "",
    isCommitted: false,
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const guard = useLeaveGuard(isDirty);

  const getErrors = () => getCounterErrors(draft);
  const errors = hasSubmitted ? getErrors() : {};
  const change = (next: Partial<CounterDraft>) => {
    setIsDirty(true);
    setDraft((current) => ({ ...current, ...next }));
  };

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (isSending) return;
    setNotice(null);
    const found = getErrors();
    const firstError = counterFields.find((name) => found[name] !== undefined);
    if (firstError !== undefined) {
      focusField(formRef.current, firstError, () => setHasSubmitted(true));
      return;
    }
    setIsSending(true);
    try {
      // Thông tin cá nhân chỉ nằm trong biểu mẫu này, không lưu vào trình duyệt.
      await onSend({
        party: toParty(draft),
        statement: draft.statement.trim(),
        evidence: parseEvidence(draft.evidence),
      });
    } catch (error) {
      setNotice(getErrorMessage(error));
      setIsSending(false);
    }
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => void submit(event)}
      aria-labelledby="counter-heading"
      className="account-card takedown-form dispute-form"
    >
      <div>
        <Heading level={2} id="counter-heading" className="takedown-heading">
          Gửi phản đối
        </Heading>
        <Text as="p" display="block" className="mt-1">
          Phản đối hợp lệ thì tài liệu được khôi phục trong 72 giờ.{" "}
          <strong>
            Toàn bộ thông tin dưới đây được chuyển cho bên yêu cầu.
          </strong>
        </Text>
      </div>
      <IdentityFields value={draft} onChange={change} errors={errors} />
      <div data-field="statement">
        <TextArea
          aria-required
          label="Lý do bạn được phép chia sẻ"
          rows={4}
          maxLength={DESCRIPTION_MAX}
          value={draft.statement}
          onChange={(statement) => change({ statement })}
          status={toStatus(errors.statement)}
        />
      </div>
      <div data-field="evidence">
        <EvidenceInput
          label="Chứng cứ được phép"
          description="Liên kết tới email, thông báo, trang công bố, hoặc mô tả giấy tờ bạn có. Tối đa 20 mục."
          value={draft.evidence}
          onChange={(evidence) => change({ evidence })}
          error={errors.evidence}
        />
      </div>
      <div data-field="isCommitted" className="setup-consents">
        <CheckboxInput
          aria-required
          label="Tôi chịu trách nhiệm về nội dung phản đối này"
          value={draft.isCommitted}
          onChange={(isCommitted) => change({ isCommitted })}
          status={toStatus(errors.isCommitted)}
        />
      </div>
      <div role="alert">
        {notice !== null && (
          <Text as="p" display="block" weight="semibold">
            {notice}
          </Text>
        )}
      </div>
      <Button
        type="submit"
        isLoading={isSending}
        variant="primary"
        size="lg"
        label="Gửi phản đối"
        className="h-13.5 justify-self-start px-7.5 text-lg max-sm:w-full"
      />
      <ConfirmDialog
        isOpen={guard.isAsking}
        onClose={guard.stay}
        title="Rời trang này?"
        confirmLabel="Rời trang"
        cancelLabel="Ở lại"
        onConfirm={guard.leave}
      >
        <Text as="p">Phần bạn vừa nhập sẽ mất.</Text>
      </ConfirmDialog>
    </form>
  );
}
