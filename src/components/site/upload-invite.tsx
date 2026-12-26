"use client";

import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { attachLens } from "@/components/glass/attach-lens";

interface UploadInviteProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title?: string;
  /** Lý do cần đăng nhập. Mặc định là lời mời khi tải tài liệu lên. */
  children?: ReactNode;
}

export function UploadInvite({
  isOpen,
  onOpenChange,
  title = "Đăng nhập để nhận điểm đóng góp",
  children = "Tài liệu tải lên phải gắn với tài khoản email VNU và có điểm khi được duyệt. Xem và tải xuống không cần đăng nhập.",
}: UploadInviteProps) {
  const close = () => onOpenChange(false);
  return (
    <Dialog
      ref={attachLens}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      width={560}
      padding={6}
      className="glass glass-dense invite"
    >
      <VStack gap={5}>
        <DialogHeader title={title} onOpenChange={onOpenChange} />
        <Text as="p">{children}</Text>
        <HStack gap={2} wrap="wrap" className="invite-actions">
          <Button
            variant="primary"
            size="lg"
            label="Đăng nhập bằng email VNU"
            href="/login"
            onClick={close}
          />
          <Button variant="ghost" size="lg" label="Để sau" onClick={close} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
