"use client";

import { Suspense, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { withNext } from "@/lib/safe-next";

interface LoginInviteProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  /** Lý do cần đăng nhập. */
  children: ReactNode;
  /** Cách làm việc đó mà không cần tài khoản, thay cho nút "Để sau". */
  alternative?: { label: string; href: string };
}

const loginButton = {
  variant: "primary",
  size: "lg",
  label: "Đăng nhập bằng email VNU",
} as const;

function LoginHref({ onClick }: { onClick: () => void }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const next =
    pathname === "/login"
      ? searchParams.get("next")
      : `${pathname}?${searchParams}`.replace(/\?$/, "");
  return (
    <Button
      {...loginButton}
      href={withNext("/login", next)}
      onClick={onClick}
    />
  );
}

/** Đăng nhập xong thì quay lại trang đang xem, giữ cả bộ lọc trên URL. */
export function LoginLink({ onClick }: { onClick: () => void }) {
  return (
    <Suspense fallback={<Button {...loginButton} href="/login" />}>
      <LoginHref onClick={onClick} />
    </Suspense>
  );
}

export function LoginInvite({
  isOpen,
  onOpenChange,
  title,
  children,
  alternative,
}: LoginInviteProps) {
  const close = () => onOpenChange(false);
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      width={640}
      maxHeight="var(--card-height)"
      padding={6}
      className="glass glass-dense floating-card"
    >
      <VStack gap={5}>
        <DialogHeader title={title} onOpenChange={onOpenChange} />
        <Text as="p">{children}</Text>
        <HStack gap={2} wrap="wrap" className="invite-actions">
          <LoginLink onClick={close} />
          {alternative ? (
            <Button size="lg" {...alternative} onClick={close} />
          ) : (
            <Button variant="ghost" size="lg" label="Để sau" onClick={close} />
          )}
        </HStack>
      </VStack>
    </Dialog>
  );
}
