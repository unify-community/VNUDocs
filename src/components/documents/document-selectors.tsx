import { Selector } from "@astryxdesign/core/Selector";
import type {
  DocumentFilterOptions,
  DocumentListFilters,
  DocumentSort,
} from "@/lib/document-filters";

const ALL = "all";
const sortOptions: { value: DocumentSort; label: string }[] = [
  { value: "upvotes", label: "Nhiều upvote nhất" },
  { value: "newest", label: "Mới nhất" },
];

interface DocumentSelectorsProps {
  options: DocumentFilterOptions;
  filters: DocumentListFilters;
  onChange: (next: Partial<DocumentListFilters>) => void;
  /** Xếp dọc và hiện nhãn, dùng trong ngăn kéo. */
  isStacked?: boolean;
}

/** Ô chọn kỳ học và cách sắp xếp. Không có gì để chọn thì ẩn ô đó. */
export function DocumentSelectors({
  options: { studyTerms },
  filters: { studyTerm, sort },
  onChange,
  isStacked = false,
}: DocumentSelectorsProps) {
  const shared = {
    isLabelHidden: !isStacked,
    variant: isStacked ? "input" : "secondary",
    size: "lg",
    width: isStacked ? "100%" : undefined,
    containerClassName: isStacked ? undefined : "folder-select",
  } as const;

  return (
    <>
      {studyTerms.length > 0 && (
        <Selector
          {...shared}
          label="Kỳ học"
          options={[
            { value: ALL, label: "Mọi kỳ học" },
            ...studyTerms.map((value) => ({ value, label: value })),
          ]}
          value={studyTerm ?? ALL}
          onChange={(value) =>
            onChange({ studyTerm: value === ALL ? undefined : value })
          }
        />
      )}
      <Selector
        {...shared}
        containerClassName={isStacked ? undefined : "folder-select folder-sort"}
        label="Sắp xếp"
        options={sortOptions}
        value={sort}
        onChange={(value) =>
          onChange({ sort: value === "newest" ? "newest" : "upvotes" })
        }
      />
    </>
  );
}
