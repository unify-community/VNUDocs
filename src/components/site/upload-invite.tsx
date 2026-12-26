"use client";

import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { attachLens } from "@/components/glass/attach-lens";

export interface UploadInviteProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

/** Hiện khi khách bấm "Tải tài liệu lên". */
export function UploadInvite({ isOpen, onOpenChange }: UploadInviteProps) {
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
        <DialogHeader
          title="Đăng nhập để nhận điểm đóng góp"
          onOpenChange={onOpenChange}
        />
        <Text as="p">
          Tài liệu bạn tải lên cần gắn với một tài khoản email VNU. Xem và tải
          tài liệu về thì không cần đăng nhập.
        </Text>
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
