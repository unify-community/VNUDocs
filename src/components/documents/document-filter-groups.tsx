import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import {
  filterDocuments,
  type DocumentFilterOptions,
  type DocumentListFilters,
  type DocumentListKind,
} from "@/lib/document-filters";
import type { DocumentView } from "@/lib/data";
import { documentTypeLabels, schoolLabels } from "@/lib/labels";

const ALL = "all";

type Choices = Pick<DocumentListFilters, "type" | "studyTerm" | "school">;

interface DocumentFilterGroupsProps {
  documents: readonly DocumentView[];
  options: DocumentFilterOptions;
  list: DocumentListKind;
  filters: Choices;
  onChange: (next: Choices) => void;
}

/**
 * Mỗi nhóm chọn một mục. Số cạnh mục là số tài liệu sẽ thấy khi bấm vào đó, đã
 * tính các nhóm còn lại. Nhóm trường chỉ có khi danh sách gồm nhiều trường.
 */
export function DocumentFilterGroups({
  documents,
  options: { studyTerms, schools = [] },
  list: { types },
  filters,
  onChange,
}: DocumentFilterGroupsProps) {
  const { type, studyTerm, school } = filters;
  const toItem = (label: string, choice: Choices, value = ALL) => ({
    value,
    label,
    choice,
    count: filterDocuments(documents, { ...filters, ...choice }).length,
  });
  const groups = [
    {
      label: "Loại tài liệu",
      value: type,
      items: [
        toItem("Tất cả", { type: undefined }),
        ...types.map((item) =>
          toItem(documentTypeLabels[item], { type: item }, item),
        ),
      ],
    },
    {
      label: "Kỳ học",
      value: studyTerm,
      items: [
        toItem("Tất cả", { studyTerm: undefined }),
        ...studyTerms.map((item) => toItem(item, { studyTerm: item }, item)),
      ],
    },
    {
      label: "Trường",
      value: school,
      items: [
        toItem("Tất cả", { school: undefined }),
        ...schools.map((item) =>
          toItem(schoolLabels[item], { school: item }, item),
        ),
      ],
    },
  ].filter(({ items }) => items.length > 1);

  return groups.map((group) => (
    <RadioList
      key={group.label}
      label={group.label}
      value={group.value ?? ALL}
      onChange={(value: string) => {
        const item = group.items.find((candidate) => candidate.value === value);
        if (item) onChange(item.choice);
      }}
      containerClassName="filter-group"
    >
      {group.items.map(({ value, label, count }) => (
        <RadioListItem
          key={value}
          value={value}
          label={label}
          aria-label={`${label}, ${count} tài liệu`}
          endContent={<span className="filter-count">{count}</span>}
        />
      ))}
    </RadioList>
  ));
}
