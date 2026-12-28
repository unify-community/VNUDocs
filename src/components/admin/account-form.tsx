"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { focusField } from "@/components/focus-field";
import { DialogActions } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import {
  ADMIN_TEXT_MAX,
  getAccountState,
  getLockErrors,
  MAX_LOCK_DAYS,
  MIN_LOCK_DAYS,
  type LockDraft,
} from "@/lib/admin-forms";
import type { IsoDateTime, User } from "@/lib/types";

const levelOptions = [
  { value: "warning", label: "Cảnh cáo, vẫn dùng bình thường" },
  {
    value: "temporary",
    label: `Khóa tạm từ ${MIN_LOCK_DAYS} đến ${MAX_LOCK_DAYS} ngày`,
  },
  { value: "permanent", label: "Khóa vĩnh viễn" },
] as const;

const fields = ["level", "days", "reason"] as const;

/** Nút ghi đúng việc sẽ làm. */
function getSubmitLabel(
  { level, removesAvatar }: LockDraft,
  isLocked: boolean,
): string {
  switch (level) {
    case "warning":
      return "Gửi cảnh cáo";
    case "temporary":
      return "Khóa tạm";
    case "permanent":
      return "Khóa vĩnh viễn";
    case "none":
      return isLocked ? "Mở khóa" : "Bỏ cảnh cáo";
    case null:
      return removesAvatar ? "Gỡ ảnh đại diện" : "Áp dụng";
  }
}

export function AccountForm({
  user,
  now,
  isPending,
  onSave,
  onCancel,
}: {
  user: User;
  now: IsoDateTime;
  isPending: boolean;
  onSave: (draft: LockDraft) => void;
  onCancel: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<LockDraft>({
    level: null,
    days: "14",
    reason: "",
    removesAvatar: false,
  });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const errors = getLockErrors(draft);
  const shown = hasSubmitted ? errors : {};
  const state = getAccountState(user, now);
  const isLocked = state === "locked";
  const options = [
    ...(state === "normal"
      ? []
      : [
          {
            value: "none" as const,
            label: isLocked ? "Mở khóa tài khoản" : "Bỏ cảnh cáo",
          },
        ]),
    ...levelOptions,
  ];
  const change = (next: Partial<LockDraft>) => setDraft({ ...draft, ...next });

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const firstError = fields.find((field) => errors[field] !== undefined);
    if (firstError === undefined) onSave(draft);
    else focusField(formRef.current, firstError, () => setHasSubmitted(true));
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit}>
      <VStack gap={5}>
        <div data-field="level">
          <RadioList
            label="Mức xử lý"
            value={draft.level ?? ""}
            onChange={(value) =>
              change({
                level:
                  options.find((option) => option.value === value)?.value ??
                  null,
              })
            }
            status={toStatus(shown.level)}
            controlClassName="report-reasons"
          >
            {options.map(({ value, label }) => (
              <RadioListItem
                key={value}
                value={value}
                label={label}
                className="report-reason"
              />
            ))}
          </RadioList>
        </div>
        {draft.level === "temporary" && (
          <div data-field="days">
            <TextInput
              aria-required
              label="Số ngày khóa"
              size="lg"
              width="100%"
              inputMode="numeric"
              autoComplete="off"
              value={draft.days}
              onChange={(days) => change({ days })}
              status={toStatus(shown.days)}
            />
          </div>
        )}
        <div data-field="reason">
          <TextArea
            aria-required
            label="Lý do, người dùng sẽ thấy"
            rows={3}
            maxLength={ADMIN_TEXT_MAX}
            value={draft.reason}
            onChange={(reason) => change({ reason })}
            status={toStatus(shown.reason)}
          />
        </div>
        {user.avatarUrl !== null && (
          <div className="setup-consents">
            <CheckboxInput
              label="Gỡ ảnh đại diện"
              description="Tài khoản trở về ảnh mặc định."
              value={draft.removesAvatar}
              onChange={(removesAvatar) => change({ removesAvatar })}
            />
          </div>
        )}
        <DialogActions
          type="submit"
          isPending={isPending}
          variant={
            draft.level === "permanent"
              ? "destructive"
              : draft.level === "temporary"
                ? "caution"
                : "primary"
          }
          confirmLabel={getSubmitLabel(draft, isLocked)}
          cancelLabel="Hủy"
          onCancel={onCancel}
        />
      </VStack>
    </form>
  );
}
