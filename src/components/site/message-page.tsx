import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CatSit } from "@/components/illustrations/cats";
import { ShelfBooks, type ShelfBook } from "./shelf-books";
import { poke } from "@/components/motion/play-props";

const leftBooks: readonly ShelfBook[] = [
  ["violet", 9.375],
  ["butter", 11.125],
  ["sky", 8.25],
];
const rightBooks: readonly ShelfBook[] = [
  ["coral", 10.5],
  ["plum", 8.75],
  ["lilac", 11.5],
];

interface MessagePageProps {
  title: string;
  description: string;
  children: ReactNode;
}

/** Trang 404 và trang lỗi: mèo ngồi giữa hàng sách. */
export function MessagePage({
  title,
  description,
  children,
}: MessagePageProps) {
  return (
    <VStack
      gap={6}
      hAlign="center"
      className="mx-auto w-full max-w-3xl px-4 pt-32 pb-16 text-center md:px-8 md:pt-40"
    >
      <div aria-hidden {...poke} className="message-shelf">
        <div className="shelf-row">
          <ShelfBooks books={leftBooks} />
          <CatSit className="message-cat" />
          <ShelfBooks books={rightBooks} />
        </div>
        <div className="shelf-board" />
      </div>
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
