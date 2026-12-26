import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

export interface MessagePageProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Bố cục chung của trang 404 và trang lỗi. */
export function MessagePage({
  title,
  description,
  children,
}: MessagePageProps) {
  return (
    <VStack
      gap={6}
      hAlign="start"
      className="mx-auto w-full max-w-3xl px-4 pt-32 pb-16 md:px-8 md:pt-40"
    >
      <VStack gap={2}>
        <Heading level={1} type="display-2">
          {title}
        </Heading>
        <Text as="p">{description}</Text>
      </VStack>
      {children}
    </VStack>
  );
}
