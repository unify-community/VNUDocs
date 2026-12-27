"use client";

import { type CSSProperties } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { EmptyShelf } from "@/components/empty-shelf";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import { useShowMore } from "@/components/show-more";
import type { DocumentView } from "@/lib/data";
import { getDocumentIllustration } from "@/lib/document-illustration";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { documentTypeLabels } from "@/lib/labels";
import {
  chunk,
  getSheetDrop,
  getSheetTilt,
  groupByApprovedMonth,
  type DocumentMonth,
} from "@/lib/new-documents";
import type { DocumentType } from "@/lib/types";
import { parseType, writeType } from "./type-filter";

const MONTHS_PER_STEP = 3;
/** Màn rộng treo 4 tờ một dây, hẹp hơn thì tách thành hai dây 2 tờ. */
const SHEETS_PER_LINE = 4;
const SHEETS_PER_HALF = 2;

function Rope() {
  return (
    <svg
      viewBox="0 0 1000 60"
      preserveAspectRatio="none"
      aria-hidden
      className="rope"
    >
      <path
        d="M0 8Q500 78 1000 8"
        fill="none"
        stroke="var(--vnudocs-rope)"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Sheet({
  document,
  style,
}: {
  document: DocumentView;
  style: CSSProperties;
}) {
  const { id, title, type, course, approvedAt } = document;
  return (
    <Link href={`/documents/${id}`} className="sheet" style={style}>
      <span aria-hidden className="sheet-clip" />
      <DocumentIllustration
        name={getDocumentIllustration(course.name, type)}
        className="sheet-picture"
      />
      <span className="sheet-body">
        <DocumentTypeTag type={type} />
        <Heading level={3} className="sheet-title">
          {stripSamplePrefix(title)}
        </Heading>
        <Text as="p" display="block">
          {course.name}
        </Text>
        {approvedAt !== null && (
          <Text as="p" display="block" color="secondary">
            Duyệt ngày {formatDate(approvedAt)}
          </Text>
        )}
      </span>
    </Link>
  );
}

function Month({
  month: { key, label, documents },
  monthIndex,
}: {
  month: DocumentMonth<DocumentView>;
  monthIndex: number;
}) {
  const id = `thang-${key}`;
  return (
    <section aria-labelledby={id}>
      <div className="month-header">
        {/* Nút xem thêm đưa focus tới tiêu đề của tháng vừa hiện. */}
        <Heading level={2} type="display-3" id={id} tabIndex={-1}>
          Tháng {label}
        </Heading>
        <Text color="secondary">{documents.length} tài liệu</Text>
      </div>
      <div role="list">
        {chunk(documents, SHEETS_PER_LINE).map((line, lineIndex) => (
          <div key={line[0]?.id} className="line">
            <Rope />
            {chunk(line, SHEETS_PER_HALF).map((half, halfIndex) => (
              <div key={half[0]?.id} className="line-half">
                <Rope />
                {half.map((document, index) => {
                  const position = halfIndex * SHEETS_PER_HALF + index;
                  return (
                    <div key={document.id} role="listitem">
                      <Sheet
                        document={document}
                        style={
                          {
                            "--drop": getSheetDrop(
                              position,
                              line.length,
                              SHEETS_PER_LINE,
                            ),
                            "--half-drop": getSheetDrop(
                              index,
                              half.length,
                              SHEETS_PER_HALF,
                            ),
                            "--tilt": `${getSheetTilt(
                              monthIndex,
                              lineIndex * SHEETS_PER_LINE + position,
                            )}deg`,
                          } as CSSProperties
                        }
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ClotheslineList({
  documents,
  type,
}: {
  documents: DocumentView[];
  type?: DocumentType;
}) {
  const months = groupByApprovedMonth(
    type === undefined
      ? documents
      : documents.filter((document) => document.type === type),
  );
  const { limit, listRef, showMore } = useShowMore(
    MONTHS_PER_STEP,
    MONTHS_PER_STEP,
    type ?? "",
  );

  if (months.length === 0) {
    return type === undefined ? (
      <EmptyShelf
        title="Chưa có tài liệu nào được duyệt"
        description="Tài liệu sẽ được treo lên đây sau khi duyệt."
      >
        <Button size="lg" label="Xem các môn học" href="/courses" />
      </EmptyShelf>
    ) : (
      <EmptyShelf
        title={`Chưa có tài liệu loại ${documentTypeLabels[type]}`}
        description="Các loại khác vẫn có tài liệu mới."
      >
        <Button
          size="lg"
          label="Bỏ lọc"
          onClick={() => writeType(undefined)}
          className="px-5"
        />
      </EmptyShelf>
    );
  }
  return (
    <>
      <ol ref={listRef} className="months">
        {months.slice(0, limit).map((month, index) => (
          <li key={month.key}>
            <Month month={month} monthIndex={index} />
          </li>
        ))}
      </ol>
      {months.length > limit && (
        <div className="mt-12 text-center">
          <Button size="lg" label="Xem các tháng trước" onClick={showMore} />
        </div>
      )}
    </>
  );
}

/** Phải nằm trong Suspense. */
export function Clotheslines({ documents }: { documents: DocumentView[] }) {
  return (
    <ClotheslineList
      documents={documents}
      type={parseType(useSearchParams())}
    />
  );
}
