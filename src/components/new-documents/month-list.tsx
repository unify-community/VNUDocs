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
  COURSES_PER_MONTH,
  getLatestPerCourse,
  RECENT_MONTHS,
  type DocumentMonth,
} from "@/lib/new-documents";
import type { DocumentType } from "@/lib/types";
import { parseType, writeType } from "./type-filter";

function Sheet({
  document,
  style,
}: {
  document: DocumentView;
  style: CSSProperties;
}) {
  const { id, title, type, course, approvedAt } = document;
  return (
    <Link
      href={`/documents/${id}`}
      data-tilt-card
      className="sheet"
      style={style}
    >
      <span className="sheet-frame">
        <DocumentIllustration
          name={getDocumentIllustration(course.name, type)}
          className="sheet-picture"
        />
      </span>
      <span className="sheet-body">
        <DocumentTypeTag type={type} />
        <Heading level={3} className="sheet-title">
          {stripSamplePrefix(title)}
        </Heading>
        <Text as="p" display="block">
          {course.name}
        </Text>
        {approvedAt !== null && (
          <Text as="p" display="block" color="secondary" className="sheet-date">
            Duyệt ngày {formatDate(approvedAt)}
          </Text>
        )}
      </span>
    </Link>
  );
}

function Month({
  month: { key, label, documents },
}: {
  month: DocumentMonth<DocumentView>;
}) {
  const id = `thang-${key}`;
  return (
    <section aria-labelledby={id}>
      <Heading level={2} type="display-3" id={id} className="mb-4">
        Tháng {label}
      </Heading>
      <ul className="month-documents">
        {documents.map((document, index) => (
          <li key={document.id}>
            <Sheet
              document={document}
              style={{ "--i": index } as CSSProperties}
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

interface MonthListProps {
  /** Các tháng gần đây, đủ mọi loại tài liệu. */
  months: DocumentMonth<DocumentView>[];
  type?: DocumentType;
}

export function MonthList({ months, type }: MonthListProps) {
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
        description="Tài liệu sẽ hiện ở đây sau khi duyệt."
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
    <ol className="months">
      {shown.map((month) => (
        <li key={month.key}>
          <Month month={month} />
        </li>
      ))}
    </ol>
  );
}

/** Phải nằm trong Suspense. */
export function RecentMonths({ months }: Pick<MonthListProps, "months">) {
  return <MonthList months={months} type={parseType(useSearchParams())} />;
}
