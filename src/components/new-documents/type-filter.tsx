"use client";

import { useSearchParams } from "next/navigation";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { createScrollHint } from "@/components/scroll-hint";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";
import {
  buildSearch,
  writeSearch,
  type SearchParamsReader,
} from "@/lib/url-filters";

const ALL = "all";
const types = Object.keys(documentTypeLabels) as DocumentType[];

const attachScroller = createScrollHint(
  ".type-filter-scroll",
  ".astryx-segmented-control-item:last-child",
);

/** Giá trị lạ trên URL coi như không lọc. */
export const parseType = (params: SearchParamsReader) =>
  types.find((type) => type === params.get("type"));

export const writeType = (type: DocumentType | undefined) =>
  writeSearch(buildSearch({ type }), "push");

export function TypeFilterControl({ type }: { type?: DocumentType }) {
  return (
    <div ref={attachScroller} className="type-filter">
      <div className="type-filter-scroll">
        <SegmentedControl
          label="Loại tài liệu"
          size="lg"
          value={type ?? ALL}
          onChange={(value) => writeType(types.find((item) => item === value))}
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

/** Phải nằm trong Suspense. */
export function TypeFilter() {
  return <TypeFilterControl type={parseType(useSearchParams())} />;
}
