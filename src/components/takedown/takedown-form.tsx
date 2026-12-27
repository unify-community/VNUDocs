"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useSearchParams } from "next/navigation";
import { EvidenceInput } from "@/components/evidence-input";
import { focusField } from "@/components/focus-field";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import { useLeaveGuard } from "@/components/use-leave-guard";
import { CONTACT_EMAIL } from "@/lib/legal";
import { submitTakedown } from "@/lib/session/takedown-store";
import {
  DESCRIPTION_MAX,
  emptyIdentity,
  getTakedownErrors,
  parseDocumentLink,
  requesterRoleLabels,
  takedownFields,
  toRequesterType,
  type RequesterRole,
  type TakedownDraft,
  type TakedownField,
} from "@/lib/takedown-form";
import type { TakedownTrack } from "@/lib/types";
import { IdentityFields } from "./identity-fields";

const trackChoices: {
  value: TakedownTrack;
  label: string;
  description: string;
}[] = [
  {
    value: "B",
    label: "Bản quyền",
    description: "Tài liệu dùng nội dung của tôi khi chưa được phép.",
  },
  {
    value: "A",
    label: "Khẩn cấp",
    description: "Lộ đề thi bảo mật, lộ thông tin cá nhân, mã độc.",
  },
];
const roles = Object.keys(requesterRoleLabels) as RequesterRole[];

const evidenceHints: Record<RequesterRole, string> = {
  owner:
    "Giấy chứng nhận, quyết định, bản gốc. Nhiều giấy thì gộp thành một PDF.",
  representative:
    "Giấy chứng nhận, quyết định, bản gốc của chủ sở hữu. Nhiều giấy thì gộp thành một PDF.",
  authority: "Công văn hoặc quyết định yêu cầu gỡ bỏ.",
};

interface Receipt {
  id: string;
  track: TakedownTrack;
  role: RequesterRole | null;
}

function ReceiptDialog({
  receipt,
  onClose,
}: {
  receipt: Receipt | null;
  onClose: () => void;
}) {
  const { track, role } = receipt ?? {};
  const next =
    role === "authority"
      ? "Yêu cầu hợp lệ của cơ quan nhà nước được xử lý trong 24 giờ từ lúc nhận. Tài liệu bị gỡ hẳn, không chờ người đăng phản đối."
      : track === "A"
        ? "Ban quản trị kiểm tra và ẩn tài liệu ngay nếu đúng là vi phạm khẩn cấp."
        : "Hồ sơ đủ thì tài liệu bị tạm ẩn trong 72 giờ. Người đăng nhận chứng cứ của bạn và có 10 ngày làm việc để phản đối.";
  return (
    <Dialog
      isOpen={receipt !== null}
      onOpenChange={onClose}
      purpose="form"
      width={520}
      maxHeight="var(--card-height)"
      padding={6}
      className="glass glass-dense floating-card"
    >
      <VStack gap={5}>
        <DialogHeader title="Đã nhận yêu cầu" onOpenChange={onClose} />
        <VStack gap={3}>
          <Text as="p">
            Mã hồ sơ là <strong className="case-code">{receipt?.id}</strong>.
            Ghi lại mã này để hỏi tiến độ qua email {CONTACT_EMAIL}.
          </Text>
          <Text as="p">{next}</Text>
        </VStack>
        <HStack gap={2} wrap="wrap" className="dialog-actions dialog-choices">
          <Button variant="primary" size="lg" label="Về trang chủ" href="/" />
          <Button size="lg" label="Gửi yêu cầu khác" onClick={onClose} />
        </HStack>
      </VStack>
    </Dialog>
  );
}

const createDraft = (link: string): TakedownDraft => ({
  ...emptyIdentity,
  track: null,
  link,
  description: "",
  role: null,
  isCommitted: false,
});

/** Phải nằm trong Suspense, vì đọc `?document=` từ địa chỉ. */
export function TakedownForm({
  documentIds,
}: {
  documentIds: readonly string[];
}) {
  const documentId = useSearchParams().get("document");
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() =>
    createDraft(
      documentId === null ? "" : `/documents/${encodeURIComponent(documentId)}`,
    ),
  );
  const [evidence, setEvidence] = useState<File | null>(null);
  const [authorization, setAuthorization] = useState<File | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const guard = useLeaveGuard(isDirty);
  const { track, role } = draft;

  const getErrors = () =>
    getTakedownErrors(draft, {
      host: window.location.host,
      documentExists: (id) => documentIds.includes(id),
      hasEvidence: evidence !== null,
      hasAuthorization: authorization !== null,
    });
  // Chỉ báo lỗi sau lần gửi đầu tiên, từ đó lỗi đổi theo từng lần sửa.
  const errors = hasSubmitted ? getErrors() : {};
  const change = (next: Partial<TakedownDraft>) => {
    setIsDirty(true);
    setDraft((current) => ({ ...current, ...next }));
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const found = getErrors();
    const firstError = takedownFields.find(
      (name: TakedownField) => found[name] !== undefined,
    );
    if (firstError !== undefined) {
      focusField(formRef.current, firstError, () => setHasSubmitted(true));
      return;
    }
    const target = parseDocumentLink(draft.link, window.location.host);
    if (track === null || target === null) return;
    // Chỉ mã hồ sơ, tài liệu, luồng, trạng thái và thời điểm được lưu.
    const id = submitTakedown({
      documentId: target,
      track,
      requesterType: toRequesterType(role),
    });
    setIsDirty(false);
    setReceipt({ id, track, role });
    // Thông tin cá nhân và tệp rời khỏi trang ngay khi gửi xong.
    setDraft(createDraft(""));
    setEvidence(null);
    setAuthorization(null);
    setHasSubmitted(false);
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      className="account-card takedown-form"
    >
      <div data-field="track">
        <RadioList
          aria-required
          label="Chuyện gì đang xảy ra?"
          value={track ?? ""}
          onChange={(value) =>
            change({
              track:
                trackChoices.find((choice) => choice.value === value)?.value ??
                null,
            })
          }
          status={toStatus(errors.track)}
          controlClassName="track-choices"
        >
          {trackChoices.map((choice) => (
            <RadioListItem
              key={choice.value}
              {...choice}
              className="track-choice"
            />
          ))}
        </RadioList>
      </div>
      <div data-field="link">
        <TextInput
          aria-required
          label="Đường dẫn tài liệu"
          placeholder="Dán liên kết của tài liệu trên VNUDocs"
          size="lg"
          value={draft.link}
          onChange={(link) => change({ link })}
          inputMode="url"
          autoComplete="off"
          autoCapitalize="none"
          hasAutoCorrect={false}
          hasSpellCheck={false}
          status={toStatus(errors.link)}
        />
      </div>
      <div data-field="description">
        <TextArea
          aria-required
          label="Mô tả"
          placeholder="Phần nào vi phạm, vì sao?"
          rows={4}
          maxLength={DESCRIPTION_MAX}
          value={draft.description}
          onChange={(description) => change({ description })}
          status={toStatus(errors.description)}
        />
      </div>
      <div data-field="role">
        <RadioList
          aria-required={track === "B"}
          label="Bạn gửi với tư cách"
          description={
            track === "A" ? "Không bắt buộc với việc khẩn cấp." : undefined
          }
          value={role ?? ""}
          onChange={(value) =>
            change({ role: roles.find((item) => item === value) ?? null })
          }
          status={toStatus(errors.role)}
          controlClassName="type-choices role-choices"
        >
          {roles.map((item) => (
            <RadioListItem
              key={item}
              value={item}
              label={requesterRoleLabels[item]}
              className="type-choice"
            />
          ))}
        </RadioList>
        <div role="status">
          {role === "authority" && (
            <Text as="p" display="block" className="settings-note mt-3">
              Yêu cầu hợp lệ của cơ quan nhà nước được xử lý trong 24 giờ từ lúc
              nhận. Tài liệu bị gỡ hẳn, không chờ người đăng phản đối.
            </Text>
          )}
        </div>
      </div>

      {track !== "A" && (
        <section aria-labelledby="takedown-identity" className="form-section">
          <div>
            <Heading
              level={2}
              id="takedown-identity"
              className="takedown-heading"
            >
              Thông tin của bạn
            </Heading>
            <Text as="p" display="block" className="mt-1">
              Chỉ yêu cầu bản quyền mới cần phần này.{" "}
              <strong>
                Toàn bộ hồ sơ, gồm thông tin và chứng cứ dưới đây, được chuyển
                cho người đăng tài liệu.
              </strong>
            </Text>
          </div>
          <IdentityFields value={draft} onChange={change} errors={errors} />
          <div data-field="evidence">
            <EvidenceInput
              isRequired
              label={
                role === "authority"
                  ? "Văn bản yêu cầu"
                  : "Chứng cứ bạn là chủ sở hữu"
              }
              description={evidenceHints[role ?? "owner"]}
              value={evidence}
              onChange={(file) => {
                setIsDirty(true);
                setEvidence(file);
              }}
              error={errors.evidence}
            />
          </div>
          {role === "representative" && (
            <div data-field="authorization">
              <EvidenceInput
                isRequired
                label="Giấy ủy quyền"
                description="Văn bản chủ sở hữu cho phép bạn gửi thay."
                value={authorization}
                onChange={(file) => {
                  setIsDirty(true);
                  setAuthorization(file);
                }}
                error={errors.authorization}
              />
            </div>
          )}
          <div data-field="isCommitted" className="setup-consents">
            <CheckboxInput
              aria-required
              label="Tôi chịu trách nhiệm về hồ sơ này"
              description="Thông tin là đúng sự thật. Tôi bồi thường nếu yêu cầu sai gây thiệt hại."
              value={draft.isCommitted}
              onChange={(isCommitted) => change({ isCommitted })}
              status={toStatus(errors.isCommitted)}
            />
          </div>
        </section>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        label="Gửi yêu cầu"
        className="h-13.5 justify-self-start px-7.5 text-lg"
      />
      <ReceiptDialog receipt={receipt} onClose={() => setReceipt(null)} />
      <ConfirmDialog
        isOpen={guard.isAsking}
        onClose={guard.stay}
        title="Rời trang này?"
        confirmLabel="Rời trang"
        cancelLabel="Ở lại"
        onConfirm={guard.leave}
      >
        <Text as="p">Phần bạn vừa nhập và tệp đã chọn sẽ mất.</Text>
      </ConfirmDialog>
    </form>
  );
}
