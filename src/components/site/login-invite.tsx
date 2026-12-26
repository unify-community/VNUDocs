"use client";

import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

interface LoginInviteProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  /** Lý do cần đăng nhập. */
  children: ReactNode;
}

export function LoginInvite({
  isOpen,
  onOpenChange,
  title,
  children,
}: LoginInviteProps) {
  const close = () => onOpenChange(false);
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      width={640}
      padding={6}
      className="glass glass-dense floating-card"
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
