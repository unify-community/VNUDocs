"use client";

import type { ReactNode } from "react";
import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { VStack } from "@astryxdesign/core/VStack";

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Ghi đúng việc sẽ làm, ví dụ "Xóa tài liệu". */
  confirmLabel: string;
  cancelLabel: string;
  /** Màu đỏ chỉ dành cho việc mất dữ liệu hoặc mất quyền. */
  variant?: ButtonProps["variant"];
  onConfirm: () => void;
}

/** Hỏi lại trước một việc khó quay lại. Astryx giữ focus và trả về nút đã mở. */
export function ConfirmDialog({
  isOpen,
  onClose,
  title,
  children,
  confirmLabel,
  cancelLabel,
  variant = "destructive",
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(nextIsOpen) => {
        if (!nextIsOpen) onClose();
      }}
      purpose="form"
      width={520}
      maxHeight="var(--card-height)"
      padding={6}
      className="glass glass-dense floating-card"
    >
      <VStack gap={5}>
        <DialogHeader title={title} onOpenChange={onClose} />
        {children}
        <DialogActions
          confirmLabel={confirmLabel}
          cancelLabel={cancelLabel}
          variant={variant}
          onConfirm={onConfirm}
          onCancel={onClose}
        />
      </VStack>
    </Dialog>
  );
}

/** Hai nút chia đều bề ngang, xếp dọc khi hẹp. */
export function DialogActions({
  confirmLabel,
  cancelLabel,
  variant,
  onCancel,
  ...confirm
}: Pick<ConfirmDialogProps, "confirmLabel" | "cancelLabel" | "variant"> & {
  onCancel: () => void;
} & (
    | { onConfirm: () => void; type?: undefined }
    | { type: "submit"; onConfirm?: undefined }
  )) {
  return (
    <HStack gap={2} wrap="wrap" className="dialog-actions dialog-choices">
      <Button
        type={confirm.type ?? "button"}
        variant={variant}
        size="lg"
        label={confirmLabel}
        onClick={confirm.onConfirm}
      />
      <Button size="lg" label={cancelLabel} onClick={onCancel} />
    </HStack>
  );
}
