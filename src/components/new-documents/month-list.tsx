import { type CSSProperties } from "react";
import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentCover } from "@/components/documents/document-cover";
import { EmptyShelf } from "@/components/empty-shelf";
import { SchoolTag } from "@/components/school-tag";
import type { DocumentView } from "@/lib/data";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { documentTypeLabels } from "@/lib/labels";
import { RECENT_MONTHS, type DocumentMonth } from "@/lib/new-documents";
import type { DocumentType } from "@/lib/types";
import { tiltCard } from "@/components/motion/play-props";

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
      {...tiltCard}
      className="sheet"
      style={style}
    >
      <DocumentCover hasPageCount document={document} className="sheet-frame" />
      <span className="sheet-body">
        <DocumentTypeTag type={type} />
        <Heading level={3} className="sheet-title">
          {stripSamplePrefix(title)}
        </Heading>
        <Text as="p" display="block" className="tagged-line">
          <SchoolTag school={course.school} />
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
  /** Các tháng gần đây, đã lọc theo loại. */
  months: DocumentMonth<DocumentView>[];
  type?: DocumentType;
}

export function MonthList({ months, type }: MonthListProps) {
  if (months.length === 0) {
    return type === undefined ? (
      <EmptyShelf
        isCard
        title="Chưa có tài liệu nào được duyệt"
        description="Tài liệu sẽ hiện ở đây sau khi được duyệt."
      >
        <Button size="lg" label="Xem các môn học" href="/courses" />
      </EmptyShelf>
    ) : (
      <EmptyShelf
        isCard
        title={`Chưa có ${documentTypeLabels[type]} mới`}
        description={`Loại này không có tài liệu nào được duyệt trong ${RECENT_MONTHS} tháng gần đây.`}
      >
        <Button
          size="lg"
          label="Xóa bộ lọc"
          href="/new-documents"
          className="px-5"
        />
      </EmptyShelf>
    );
  }
  return (
    <ol className="months">
      {months.map((month) => (
        <li key={month.key}>
          <Month month={month} />
        </li>
      ))}
    </ol>
  );
}
