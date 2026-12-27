"use client";

import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { LoadingCopy } from "@/components/loading-copy";
import { createScrollHint } from "@/components/scroll-hint";
import type { DocumentView } from "@/lib/data";
import {
  courseList,
  filterDocuments,
  filterableTypes,
  getDocumentFilterOptions,
  parseDocumentFilters,
  sortDocuments,
  toDocumentSearch,
  type DocumentListFilters,
} from "@/lib/document-filters";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";
import { writeSearch } from "@/lib/url-filters";
import { DocumentRow } from "./document-row";
import { DocumentSelectors } from "./document-selectors";
import { FilterSheet } from "./filter-sheet";

const attachTabs = createScrollHint(".folder-tabs", ".folder-tab:last-child");
const tabs: { type: DocumentType | undefined; label: string }[] = [
  { type: undefined, label: "Tất cả" },
  ...filterableTypes.map((type) => ({ type, label: documentTypeLabels[type] })),
];

interface DocumentsFolderProps {
  documents: DocumentView[];
  isSample: boolean;
}

interface FolderViewProps extends DocumentsFolderProps {
  filters: DocumentListFilters;
  onChange: (next: Partial<DocumentListFilters>) => void;
}

function FolderView({
  documents,
  isSample,
  filters,
  onChange,
}: FolderViewProps) {
  const tabsRef = useRef<HTMLDivElement>(null);
  const { type, studyTerm, sort } = filters;
  const options = getDocumentFilterOptions(documents);
  // Số trên thẻ là số tài liệu sẽ thấy khi bấm vào thẻ đó.
  const candidates = filterDocuments(documents, { studyTerm });
  const visible = sortDocuments(filterDocuments(candidates, { type }), sort);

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
    onChange({ type: undefined, studyTerm: undefined });
    // Nút vừa bấm sẽ biến mất, nên đưa focus về thẻ đầu tiên.
    tabsRef.current?.querySelector("button")?.focus();
  };

  return (
    <>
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
              onClick={() => onChange({ type: tab.type })}
              className="folder-tab"
            >
              {tab.label} {filterDocuments(candidates, tab).length}
            </button>
          ))}
        </div>
      </div>
      <div className="folder-panel">
        <div className="folder-filters">
          <DocumentSelectors
            options={options}
            filters={filters}
            onChange={onChange}
          />
          <FilterSheet
            filters={{ studyTerm, sort }}
            cleared={{ studyTerm: undefined, sort: courseList.defaultSort }}
            onApply={onChange}
          >
            {(draft, change) => (
              <DocumentSelectors
                options={options}
                filters={draft}
                onChange={change}
                isStacked
              />
            )}
          </FilterSheet>
        </div>
        {visible.length === 0 ? (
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
          <ul>
            {visible.map((document) => (
              <li key={document.id}>
                <DocumentRow document={document} />
              </li>
            ))}
          </ul>
        )}
        {isSample && (
          <Text as="p" display="block" color="secondary" className="mt-4">
            Dữ liệu mẫu
          </Text>
        )}
      </div>
    </>
  );
}

/** Danh sách tài liệu của một môn. Mọi lựa chọn nằm trên URL. */
export function DocumentsFolder(props: DocumentsFolderProps) {
  const options = getDocumentFilterOptions(props.documents);
  const filters = parseDocumentFilters(useSearchParams(), options);
  const change = (next: Partial<DocumentListFilters>) => {
    // useSearchParams cập nhật sau một nhịp, nên đọc thẳng thanh địa chỉ.
    const params = new URLSearchParams(window.location.search);
    const current = parseDocumentFilters(params, options);
    writeSearch(toDocumentSearch({ ...current, ...next }), "push");
  };
  return (
    <div>
      <VisuallyHidden>
        <span role="status">
          Đang hiện {filterDocuments(props.documents, filters).length} tài liệu
        </span>
      </VisuallyHidden>
      <FolderView {...props} filters={filters} onChange={change} />
    </div>
  );
}

export function DocumentsFolderFallback(props: DocumentsFolderProps) {
  return (
    <LoadingCopy>
      <FolderView
        {...props}
        filters={{ sort: courseList.defaultSort }}
        onChange={() => undefined}
      />
    </LoadingCopy>
  );
}
