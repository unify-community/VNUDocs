"use client";

import { useEffect } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { withNext } from "@/lib/safe-next";

interface SessionExpiredProps {
  isOpen: boolean;
  onClose: () => void;
  /** Người dùng vừa quay lại thẻ này, có thể sau khi đã đăng nhập. */
  onReturn: () => void;
}

const getHere = () => `${window.location.pathname}${window.location.search}`;

/**
 * Phiên hết giữa chừng. Đăng nhập ở thẻ mới, vì chuyển trang ngay tại đây sẽ
 * làm mất nội dung đang nhập.
 */
export function SessionExpired({
  isOpen,
  onClose,
  onReturn,
}: SessionExpiredProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") onReturn();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [isOpen, onReturn]);

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width={640}
      maxHeight="var(--card-height)"
      padding={6}
      className="glass glass-dense floating-card"
    >
      <VStack gap={5}>
        <DialogHeader
          title="Phiên đăng nhập đã hết"
          onOpenChange={(open) => !open && onClose()}
        />
        <Text as="p">
          Đăng nhập lại ở thẻ mới rồi quay về đây làm tiếp. Nội dung bạn đang
          nhập vẫn còn nguyên.
        </Text>
        <HStack gap={2} wrap="wrap" className="invite-actions">
          <Button
            variant="primary"
            size="lg"
            label="Đăng nhập lại"
            href={isOpen ? withNext("/login", getHere()) : "/login"}
            target="_blank"
          />
          <Button variant="ghost" size="lg" label="Để sau" onClick={onClose} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
