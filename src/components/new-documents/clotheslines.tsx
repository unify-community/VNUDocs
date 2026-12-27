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
import type { DocumentView } from "@/lib/data";
import { getDocumentIllustration } from "@/lib/document-illustration";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { documentTypeLabels } from "@/lib/labels";
import {
  chunk,
  COURSES_PER_MONTH,
  getLatestPerCourse,
  getSheetDrop,
  getSheetTilt,
  RECENT_MONTHS,
  type DocumentMonth,
} from "@/lib/new-documents";
import type { DocumentType } from "@/lib/types";
import { attachWind } from "./attach-wind";
import { parseType, writeType } from "./type-filter";

/** Màn rộng treo cả tháng trên một dây, hẹp hơn thì tách thành hai dây 2 tờ. */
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
      <Heading level={2} type="display-3" id={id} className="mb-4">
        Tháng {label}
      </Heading>
      <div role="list" className="line">
        <Rope />
        {chunk(documents, SHEETS_PER_HALF).map((half, halfIndex) => (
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
                        "--i": position,
                        "--drop": getSheetDrop(
                          position,
                          documents.length,
                          COURSES_PER_MONTH,
                        ),
                        "--half-drop": getSheetDrop(
                          index,
                          half.length,
                          SHEETS_PER_HALF,
                        ),
                        "--tilt": `${getSheetTilt(monthIndex, position)}deg`,
                      } as CSSProperties
                    }
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

interface ClotheslineListProps {
  /** Các tháng gần đây, đủ mọi loại tài liệu. */
  months: DocumentMonth<DocumentView>[];
  type?: DocumentType;
}

export function ClotheslineList({ months, type }: ClotheslineListProps) {
  const shown = months
    .map((month) => ({
      ...month,
      documents: getLatestPerCourse(
        type === undefined
          ? month.documents
          : month.documents.filter((document) => document.type === type),
        COURSES_PER_MONTH,
      ),
    }))
    .filter(({ documents }) => documents.length > 0);

  if (shown.length === 0) {
    return type === undefined ? (
      <EmptyShelf
        title="Chưa có tài liệu nào được duyệt"
        description="Tài liệu sẽ được treo lên đây sau khi duyệt."
      >
        <Button size="lg" label="Xem các môn học" href="/courses" />
      </EmptyShelf>
    ) : (
      <EmptyShelf
        title={`Chưa có ${documentTypeLabels[type]} mới`}
        description={`Loại này không có tài liệu nào được duyệt trong ${RECENT_MONTHS} tháng gần đây.`}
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
    <ol ref={attachWind} className="months">
      {shown.map((month, index) => (
        <li key={month.key}>
          <Month month={month} monthIndex={index} />
        </li>
      ))}
    </ol>
  );
}

/** Phải nằm trong Suspense. */
export function Clotheslines({ months }: Pick<ClotheslineListProps, "months">) {
  return (
    <ClotheslineList months={months} type={parseType(useSearchParams())} />
  );
}
