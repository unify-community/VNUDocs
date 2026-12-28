"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import {
  CommandPalette,
  CommandPaletteInput,
  useCommandPaletteContext,
} from "@astryxdesign/core/CommandPalette";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import type { SearchSource } from "@astryxdesign/core/Typeahead";
import { VStack } from "@astryxdesign/core/VStack";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { SchoolTag } from "@/components/school-tag";
import { getSearchHref, type QuickSearchResponse } from "@/lib/quick-search";
import type { DocumentType, School } from "@/lib/types";
import { attachVisibleArea } from "./visible-area";

const DEBOUNCE_MS = 200;

interface ResultItem {
  /** Cũng là đường dẫn sẽ mở khi chọn. */
  id: string;
  label: string;
  auxiliaryData: {
    group: string;
    courseCode: string;
    school: School;
    type?: DocumentType;
  };
}

function toItems({ courses, documents }: QuickSearchResponse): ResultItem[] {
  return [
    ...courses.map(({ slug, code, name, school }) => ({
      id: `/courses/${slug}`,
      label: name,
      auxiliaryData: { group: "Môn học", courseCode: code, school },
    })),
    ...documents.map(({ id, title, type, courseCode, school }) => ({
      id: `/documents/${id}`,
      label: title,
      auxiliaryData: { group: "Tài liệu", courseCode, school, type },
    })),
  ];
}

/** CommandPalette nuốt lỗi của nguồn tìm kiếm, nên phải tự báo lỗi qua onError. */
function createSearchSource(
  onError: (hasError: boolean) => void,
): SearchSource<ResultItem> {
  let controller: AbortController | undefined;
  return {
    bootstrap: () => [],
    cancel: () => controller?.abort(),
    search: async (query) => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      await new Promise((resolve) => setTimeout(resolve, DEBOUNCE_MS));
      if (signal.aborted || query.trim() === "") return [];
      try {
        const params = new URLSearchParams({ q: query });
        const response = await fetch(`/api/search?${params}`, { signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const items = toItems(await response.json());
        onError(false);
        return items;
      } catch {
        if (!signal.aborted) onError(true);
        return [];
      }
    },
  };
}

interface QuickSearchProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function QuickSearch({ isOpen, onOpenChange }: QuickSearchProps) {
  const router = useRouter();
  const [hasError, setHasError] = useState(false);
  const [source] = useState(() => createSearchSource(setHasError));
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => attachVisibleArea(), []);

  const changeOpen = (nextIsOpen: boolean) => {
    const dialog = dialogRef.current;
    // Astryx xóa kết quả ngay khi đóng, nên giữ chiều cao cho tới lúc ẩn hẳn.
    if (!nextIsOpen && dialog !== null) {
      dialog.style.setProperty("--closing-height", `${dialog.offsetHeight}px`);
    }
    onOpenChange(nextIsOpen);
  };

  return (
    <CommandPalette
      ref={dialogRef}
      className="glass glass-dense floating-card quick-search"
      // Astryx dùng giá trị này cho cả hộp lẫn danh sách cuộn bên trong.
      maxHeight="var(--quick-search-height)"
      label="Tìm nhanh"
      isOpen={isOpen}
      onOpenChange={changeOpen}
      searchSource={source}
      value=""
      onValueChange={(href) => router.push(href)}
      input={<QuickSearchInput />}
      emptyBootstrapText="Nhập mã môn, tên môn hoặc tên tài liệu"
      emptySearchText={<EmptyMessage hasError={hasError} />}
      renderItem={(item) => <ResultRow item={item} />}
      // null thì Astryx quay về hàng gợi ý phím mặc định.
      footer={<></>}
    />
  );
}

function QuickSearchInput() {
  const palette = useCommandPaletteContext();
  const router = useRouter();

  const openSearchPage = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    if (palette === null || palette.highlightedIndex >= 0) return;
    event.preventDefault();
    if (palette.search.trim() === "") return;
    router.push(getSearchHref(palette.search));
    palette.onClose();
  };

  return (
    <CommandPaletteInput
      label="Tìm môn học hoặc tài liệu"
      placeholder="Tìm môn học hoặc tài liệu"
      onKeyDown={openSearchPage}
    />
  );
}

function EmptyMessage({ hasError }: { hasError: boolean }) {
  const palette = useCommandPaletteContext();
  if (palette?.isBusy) return "Đang tìm";
  if (!hasError) return "Không có kết quả. Thử mã môn hoặc từ khóa ngắn hơn.";

  const retry = (event: MouseEvent<HTMLElement>) => {
    // Nút biến mất ngay khi tìm lại, nên trả focus về ô nhập trước.
    event.currentTarget
      .closest("dialog")
      ?.querySelector<HTMLElement>('[role="combobox"]')
      ?.focus();
    palette?.setSearch(palette.search);
  };
  return (
    <VStack gap={3} hAlign="center">
      <Text type="inherit" color="inherit">
        Chưa tìm được do lỗi kết nối.
      </Text>
      <Button size="lg" label="Thử lại" onClick={retry} className="min-h-11" />
    </VStack>
  );
}

function ResultRow({ item }: { item: ResultItem }) {
  const { courseCode, school, type } = item.auxiliaryData;
  return (
    <HStack gap={3} vAlign="center" hAlign="between" width="100%">
      <VStack gap={0} className="min-w-0">
        <Text wordBreak="break-word">{item.label}</Text>
        {/* Chữ phụ trên dòng đang chọn không đủ 4.5:1 khi nền sau kính là đen. */}
        <Text type="supporting" color="primary" className="tagged-line">
          <SchoolTag school={school} />
          {courseCode}
        </Text>
      </VStack>
      {type !== undefined && <DocumentTypeTag type={type} />}
    </HStack>
  );
}
