"use client";

import { useState } from "react";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import {
  defaultDocumentFilters,
  type DocumentFilterOptions,
  type DocumentListFilters,
} from "@/lib/document-filters";
import { DocumentSelectors } from "./document-selectors";

type SheetFilters = Omit<DocumentListFilters, "type">;

interface FilterSheetProps {
  options: DocumentFilterOptions;
  filters: DocumentListFilters;
  onApply: (filters: SheetFilters) => void;
}

/** Bộ lọc trên điện thoại: chọn xong bấm "Áp dụng" thì danh sách mới đổi. */
export function FilterSheet({ options, filters, onApply }: FilterSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const activeCount = [filters.studyTerm, filters.lecturer].filter(
    (value) => value !== undefined,
  ).length;
  const apply = (next: SheetFilters) => {
    onApply(next);
    setIsOpen(false);
  };
  return (
    <>
      <Button
        size="lg"
        label={activeCount === 0 ? "Bộ lọc" : `Bộ lọc (${activeCount})`}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        className="folder-sheet-button px-5"
      />
      <BottomSheet
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        label="Bộ lọc tài liệu"
        height="hug"
        padding={5}
      >
        {isOpen && (
          <FilterForm options={options} filters={filters} onApply={apply} />
        )}
      </BottomSheet>
    </>
  );
}

function FilterForm({ options, filters, onApply }: FilterSheetProps) {
  const [draft, setDraft] = useState<SheetFilters>({
    studyTerm: filters.studyTerm,
    lecturer: filters.lecturer,
    sort: filters.sort,
  });
  return (
    <VStack gap={5} className="filter-sheet">
      <Heading level={2}>Bộ lọc</Heading>
      <DocumentSelectors
        options={options}
        filters={draft}
        onChange={(next) => setDraft((current) => ({ ...current, ...next }))}
        isStacked
      />
      <VStack gap={2}>
        <Button
          variant="primary"
          size="lg"
          width="100%"
          label="Áp dụng"
          onClick={() => onApply(draft)}
        />
        <Button
          size="lg"
          width="100%"
          label="Xóa bộ lọc"
          onClick={() =>
            onApply({
              studyTerm: undefined,
              lecturer: undefined,
              sort: defaultDocumentFilters.sort,
            })
          }
        />
      </VStack>
    </VStack>
  );
}
