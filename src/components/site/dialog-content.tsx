import type { ComponentProps, ReactNode } from "react";
import { DialogHeader } from "@astryxdesign/core/Dialog";
import { VStack } from "@astryxdesign/core/VStack";

type DialogContentProps = Pick<
  ComponentProps<typeof DialogHeader>,
  "title" | "onOpenChange"
> & { children: ReactNode };

export function DialogContent({ children, ...header }: DialogContentProps) {
  // DialogHeader đã có đệm dưới. Chỉ giãn cách các mục trong phần thân.
  return (
    <VStack gap={0}>
      <DialogHeader {...header} className="dialog-content-header" />
      <VStack gap={5}>{children}</VStack>
    </VStack>
  );
}
