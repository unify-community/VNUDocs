"use client";

import { useState, type ReactNode } from "react";
import { BottomSheet } from "@astryxdesign/core/BottomSheet";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { VStack } from "@astryxdesign/core/VStack";
import type { DocumentListFilters } from "@/lib/document-filters";

type SheetFilters = Partial<DocumentListFilters>;

interface FilterSheetProps<T extends SheetFilters> {
  /** Chỉ những lựa chọn có trong ngăn kéo này. */
  filters: T;
  /** Giá trị khi bấm "Xóa bộ lọc". */
  cleared: T;
  onApply: (filters: T) => void;
  /** Các ô chọn, đọc và ghi vào bản nháp. */
  children: (draft: T, change: (next: SheetFilters) => void) => ReactNode;
}

/** Bộ lọc trên màn hình hẹp: chọn xong bấm "Áp dụng" thì danh sách mới đổi. */
export function FilterSheet<T extends SheetFilters>({
  filters,
  onApply,
  ...form
}: FilterSheetProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const { type, studyTerm, school } = filters;
  const count = [type, studyTerm, school].filter(Boolean).length;
  const apply = (next: T) => {
    onApply(next);
    setIsOpen(false);
  };
  return (
    <>
      <Button
        size="lg"
        label={count === 0 ? "Bộ lọc" : `Bộ lọc (${count})`}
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
        {isOpen && <FilterForm {...form} filters={filters} onApply={apply} />}
      </BottomSheet>
    </>
  );
}

function FilterForm<T extends SheetFilters>({
  filters,
  cleared,
  onApply,
  children,
}: FilterSheetProps<T>) {
  const [draft, setDraft] = useState(filters);
  return (
    <VStack gap={5} className="filter-sheet">
      <Heading level={2}>Bộ lọc</Heading>
      {children(draft, (next) =>
        setDraft((current) => ({ ...current, ...next })),
      )}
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
          onClick={() => onApply(cleared)}
        />
      </VStack>
    </VStack>
  );
}
