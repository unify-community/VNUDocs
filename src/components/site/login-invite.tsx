"use client";

import { useState, type ReactNode } from "react";
import { signIn } from "@/lib/client-api";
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
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  async function login() {
    setPending(true);
    setFailed(false);
    try {
      const result = await signIn();
      if (result?.error) {
        setFailed(true);
        setPending(false);
      }
    } catch {
      setFailed(true);
      setPending(false);
    }
  }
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
        {failed && <Text as="p">Không thể mở Google. Vui lòng thử lại.</Text>}
        <HStack gap={2} wrap="wrap" className="invite-actions">
          <Button
            variant="primary"
            size="lg"
            label="Đăng nhập bằng email VNU"
            isDisabled={pending}
            onClick={login}
          />
          <Button variant="ghost" size="lg" label="Để sau" onClick={close} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
