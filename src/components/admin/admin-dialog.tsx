"use client";

import { useState, type ReactNode } from "react";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { VStack } from "@astryxdesign/core/VStack";

/**
 * Cửa sổ mở cho một mục. `target` vẫn giữ khi đang đóng để nội dung không biến
 * mất trước cửa sổ, `attempt` đổi để lần mở sau bắt đầu từ đầu.
 */
export function useDialogTarget<T>() {
  const [state, setState] = useState<{
    target: T | null;
    isOpen: boolean;
    attempt: number;
  }>({ target: null, isOpen: false, attempt: 0 });
  return {
    ...state,
    open: (target: T) =>
      setState(({ attempt }) => ({
        target,
        isOpen: true,
        attempt: attempt + 1,
      })),
    close: () => setState((current) => ({ ...current, isOpen: false })),
  };
}

interface AdminDialogProps {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  /** Rộng hơn khi biểu mẫu có phần xem trước. */
  width?: number | string;
  children: ReactNode;
}

/** Vỏ chung của các cửa sổ có biểu mẫu. */
export function AdminDialog({
  title,
  isOpen,
  onClose,
  width = 560,
  children,
}: AdminDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(nextIsOpen) => {
        if (!nextIsOpen) onClose();
      }}
      purpose="form"
      width={width}
      maxHeight="var(--card-height)"
      padding={6}
      className="glass glass-dense floating-card"
    >
      <VStack gap={5}>
        <DialogHeader title={title} onOpenChange={onClose} />
        {children}
      </VStack>
    </Dialog>
  );
}
