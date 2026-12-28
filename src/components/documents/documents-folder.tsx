"use client";

import { useEffect, useRef } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { createScrollHint } from "@/components/scroll-hint";
import type { DocumentView } from "@/lib/data";
import {
  countDocuments,
  courseList,
  filterableTypes,
  getDocumentFilterOptions,
  type DocumentGroup,
  type DocumentListFilters,
} from "@/lib/document-filters";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";
import { DocumentRow } from "./document-row";
import { DocumentSelectors } from "./document-selectors";
import { FilterSheet } from "./filter-sheet";
import { MoreDocuments } from "./more-documents";
import { useDocumentList } from "./use-document-list";

const attachTabs = createScrollHint(".folder-tabs", ".folder-tab:last-child");
const tabs: { type: DocumentType | undefined; label: string }[] = [
  { type: undefined, label: "Tất cả" },
  ...filterableTypes.map((type) => ({ type, label: documentTypeLabels[type] })),
];

interface DocumentsFolderProps {
  /** Đã lọc, đã sắp xếp và chỉ gồm những lượt đang xem. */
  documents: DocumentView[];
  /** Mọi tài liệu của môn, để đếm số trên từng thẻ. */
  groups: DocumentGroup[];
  filters: DocumentListFilters;
  page: number;
  isSample: boolean;
}

/** Danh sách tài liệu của một môn. Mọi lựa chọn nằm trên URL. */
export function DocumentsFolder({
  documents,
  groups,
  isSample,
  page,
  filters: current,
}: DocumentsFolderProps) {
  const { filters, change, showMore, isPending, listRef } = useDocumentList({
    filters: current,
    list: courseList,
    page,
  });
  const tabsRef = useRef<HTMLDivElement>(null);
  const { type, studyTerm, sort } = filters;
  const options = getDocumentFilterOptions(groups);
  // Số trên thẻ là số tài liệu sẽ thấy khi bấm vào thẻ đó.
  const total = countDocuments(groups, { type, studyTerm });

  // Mở trang với thẻ ở cuối thì cuộn riêng hàng thẻ, không cuộn trang.
  useEffect(() => {
    const scroller = tabsRef.current;
    const tab = scroller?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!scroller || !tab) return;
    const start = tab.offsetLeft - scroller.offsetLeft;
    const isVisible =
      start >= scroller.scrollLeft &&
      start + tab.offsetWidth <= scroller.scrollLeft + scroller.clientWidth;
    if (!isVisible) scroller.scrollLeft = start - tab.offsetWidth / 2;
  }, [type]);

  const clearFilters = () => {
    change({ type: undefined, studyTerm: undefined });
    // Nút vừa bấm sẽ biến mất, nên đưa focus về thẻ đầu tiên.
    tabsRef.current?.querySelector("button")?.focus();
  };

  return (
    <div>
      <VisuallyHidden>
        <span role="status">Đang hiện {total} tài liệu</span>
      </VisuallyHidden>
      <div ref={attachTabs} className="folder-frame">
        <div
          ref={tabsRef}
          role="group"
          aria-label="Loại tài liệu"
          className="folder-tabs"
        >
          {tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              aria-pressed={tab.type === type}
              onClick={() => change({ type: tab.type })}
              className="folder-tab"
            >
              {tab.label} {countDocuments(groups, { ...tab, studyTerm })}
            </button>
          ))}
        </div>
      </div>
      <div className="folder-panel">
        <div className="folder-filters">
          <DocumentSelectors
            options={options}
            filters={filters}
            onChange={change}
          />
          <FilterSheet
            filters={{ studyTerm, sort }}
            cleared={{ studyTerm: undefined, sort: courseList.defaultSort }}
            onApply={change}
          >
            {(draft, changeDraft) => (
              <DocumentSelectors
                options={options}
                filters={draft}
                onChange={changeDraft}
                isStacked
              />
            )}
          </FilterSheet>
        </div>
        {total === 0 ? (
          <EmptyState
            headingLevel={3}
            className="text-balance"
            title="Không có tài liệu nào khớp bộ lọc"
            description="Chọn loại hoặc kỳ học khác, hoặc xem lại tất cả."
            actions={
              <Button
                size="lg"
                label="Xóa bộ lọc"
                className="px-5"
                onClick={clearFilters}
              />
            }
          />
        ) : (
          <ul ref={listRef}>
            {documents.map((document) => (
              <li key={document.id}>
                <DocumentRow document={document} />
              </li>
            ))}
          </ul>
        )}
        <MoreDocuments
          remaining={total - documents.length}
          isLoading={isPending}
          onClick={showMore}
        />
        {isSample && (
          <Text as="p" display="block" color="secondary" className="mt-4">
            Dữ liệu mẫu
          </Text>
        )}
      </div>
    </div>
  );
}
