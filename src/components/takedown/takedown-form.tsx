"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog } from "@astryxdesign/core/Dialog";
import { DialogContent } from "@/components/site/dialog-content";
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
import { getErrorMessage, isApiError } from "@/lib/api-error";
import { sendTakedown, type TakedownInput } from "@/lib/client-api";
import { parseEvidence } from "@/lib/evidence";
import { isMockMode } from "@/lib/session/mock-mode";
import { submitTakedown } from "@/lib/session/takedown-store";
import {
  DESCRIPTION_MAX,
  emptyIdentity,
  getTakedownErrors,
  isUuid,
  parseDocumentLink,
  requesterRoleLabels,
  takedownFields,
  toParty,
  toRequesterType,
  type RequesterRole,
  type TakedownDraft,
  type TakedownField,
} from "@/lib/takedown-form";
import type { TakedownTrack } from "@/lib/types";
import { EmailFallback } from "./email-fallback";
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
    "Liên kết hoặc mô tả giấy chứng nhận, quyết định, bản gốc. Tối đa 20 mục.",
  representative:
    "Liên kết hoặc mô tả giấy chứng nhận, quyết định, bản gốc của chủ sở hữu. Tối đa 20 mục.",
  authority:
    "Số hiệu, ngày ban hành hoặc liên kết của công văn, quyết định. Tối đa 20 mục.",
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
      <DialogContent title="Đã nhận yêu cầu" onOpenChange={onClose}>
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
      </DialogContent>
    </Dialog>
  );
}

const createDraft = (link: string): TakedownDraft => ({
  ...emptyIdentity,
  track: null,
  link,
  description: "",
  role: null,
  evidence: "",
  authorization: "",
  isCommitted: false,
});

/** Trả về mã hồ sơ. Ở chế độ mẫu, nội dung và thông tin cá nhân không được lưu. */
async function send(input: TakedownInput): Promise<string> {
  if (isMockMode) return submitTakedown(input);
  return (await sendTakedown(input)).id;
}

/** Phải nằm trong Suspense, vì đọc `?document=` từ địa chỉ. */
export function TakedownForm({
  documentIds,
}: {
  /** null khi máy chủ mới biết tài liệu nào có thật. */
  documentIds: readonly string[] | null;
}) {
  const documentId = useSearchParams().get("document");
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() =>
    createDraft(
      documentId === null ? "" : `/documents/${encodeURIComponent(documentId)}`,
    ),
  );
  const [notice, setNotice] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  /** Tài liệu mà máy chủ báo là không tồn tại. */
  const [missingId, setMissingId] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const guard = useLeaveGuard(isDirty);
  const { track, role } = draft;

  const getErrors = () =>
    getTakedownErrors(draft, {
      host: window.location.host,
      documentExists: (id) =>
        id !== missingId && (documentIds?.includes(id) ?? isUuid(id)),
    });
  // Chỉ báo lỗi sau lần gửi đầu tiên, từ đó lỗi đổi theo từng lần sửa.
  const errors = hasSubmitted ? getErrors() : {};
  const change = (next: Partial<TakedownDraft>) => {
    setIsDirty(true);
    setDraft((current) => ({ ...current, ...next }));
  };

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (isSending) return;
    setNotice(null);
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
    const isCopyright = track === "B";
    const authorization = parseEvidence(draft.authorization).join("\n");
    setIsSending(true);
    let id: string;
    try {
      id = await send({
        documentId: target,
        track,
        requesterType: toRequesterType(role),
        reason: draft.description.trim(),
        evidence: isCopyright ? parseEvidence(draft.evidence) : [],
        ...(isCopyright && {
          requester: {
            ...toParty(draft),
            authorization: role === "representative" ? authorization : null,
          },
        }),
      });
    } catch (error) {
      if (isApiError(error, "DOCUMENT")) {
        setMissingId(target);
        focusField(formRef.current, "link", () => setHasSubmitted(true));
      } else setNotice(getErrorMessage(error));
      return;
    } finally {
      setIsSending(false);
    }
    setIsDirty(false);
    setReceipt({ id, track, role });
    // Thông tin cá nhân rời khỏi trang ngay khi gửi xong.
    setDraft(createDraft(""));
    setHasSubmitted(false);
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => void submit(event)}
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
          placeholder="Dán đường dẫn tài liệu"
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
              label={
                role === "authority"
                  ? "Văn bản yêu cầu"
                  : "Chứng cứ bạn là chủ sở hữu"
              }
              description={evidenceHints[role ?? "owner"]}
              value={draft.evidence}
              onChange={(evidence) => change({ evidence })}
              error={errors.evidence}
            />
          </div>
          {role === "representative" && (
            <div data-field="authorization">
              <EvidenceInput
                label="Giấy ủy quyền"
                description="Liên kết hoặc mô tả văn bản chủ sở hữu cho phép bạn gửi thay. Tối đa 500 ký tự."
                value={draft.authorization}
                onChange={(authorization) => change({ authorization })}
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

      <div role="alert">
        {notice !== null && (
          <>
            <Text as="p" display="block" weight="semibold">
              {notice}
            </Text>
            <EmailFallback />
          </>
        )}
      </div>
      <Button
        type="submit"
        isLoading={isSending}
        variant="primary"
        size="lg"
        label="Gửi yêu cầu"
        className="h-13.5 justify-self-start px-7.5 text-lg max-sm:w-full"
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
        <Text as="p">Phần bạn vừa nhập sẽ mất.</Text>
      </ConfirmDialog>
    </form>
  );
}
