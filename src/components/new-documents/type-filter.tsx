"use client";

import { startTransition, useOptimistic } from "react";
import { useRouter } from "next/navigation";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { createScrollHint } from "@/components/scroll-hint";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";
import { buildSearch } from "@/lib/url-filters";

const ALL = "all";
const types = Object.keys(documentTypeLabels) as DocumentType[];

const attachScroller = createScrollHint(
  ".type-filter-scroll",
  ".astryx-segmented-control-item:last-child",
);

export function TypeFilter({ type }: { type?: DocumentType }) {
  const router = useRouter();
  const [shown, setShown] = useOptimistic(type);
  const change = (next: DocumentType | undefined) =>
    startTransition(() => {
      setShown(next);
      router.push(`/new-documents${buildSearch({ type: next })}`, {
        scroll: false,
      });
    });
  return (
    <div ref={attachScroller} className="type-filter">
      <div className="type-filter-scroll">
        <SegmentedControl
          label="Loại tài liệu"
          size="lg"
          value={shown ?? ALL}
          onChange={(value) => change(types.find((item) => item === value))}
        >
          <SegmentedControlItem value={ALL} label="Tất cả" />
          {types.map((item) => (
            <SegmentedControlItem
              key={item}
              value={item}
              label={documentTypeLabels[item]}
            />
          ))}
        </SegmentedControl>
      </div>
    </div>
  );
}
