import type { ReactNode } from "react";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { CatPeek } from "@/components/illustrations/cats";
import { poke } from "@/components/motion/play-props";

/** Chỗ trống: mèo ló đầu trên mép và một việc để làm tiếp. */
export function EmptyShelf({
  title,
  description,
  headingLevel = 2,
  children,
}: {
  title: string;
  description: string;
  headingLevel?: 2 | 3;
  children: ReactNode;
}) {
  return (
    <EmptyState
      headingLevel={headingLevel}
      icon={<CatPeek {...poke} className="empty-cat" />}
      title={title}
      description={description}
      actions={children}
      className="text-balance"
    />
  );
}
