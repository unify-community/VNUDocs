import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentCover } from "@/components/documents/document-cover";
import { EmptyShelf } from "@/components/empty-shelf";
import { PaperPlane } from "@/components/illustrations/paper-plane";
import { Reveal } from "@/components/motion/reveal";
import { SchoolTag } from "@/components/school-tag";
import type { DocumentView } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";
import { tiltCard } from "@/components/motion/play-props";

const links = [
  { href: "/new-documents", label: "Xem tài liệu mới" },
  { href: "/search", label: "Xem tất cả tài liệu" },
];

type NoticeDocument = Pick<
  DocumentView,
  "id" | "title" | "type" | "course" | "pageCount" | "previewUrl"
>;

export function Notice({ document }: { document: NoticeDocument }) {
  const { id, title, type, course } = document;
  return (
    <Link href={`/documents/${id}`} {...tiltCard} className="notice">
      <DocumentCover
        hasPageCount
        document={document}
        className="notice-frame"
      />
      <span className="notice-body">
        <DocumentTypeTag type={type} />
        <Heading level={3} className="notice-title">
          {stripSamplePrefix(title)}
        </Heading>
        <Text as="p" display="block" className="tagged-line">
          <SchoolTag school={course.school} />
          {course.name}
        </Text>
      </span>
    </Link>
  );
}

export function NoticeBoard({
  documents,
  isSample,
}: {
  documents: NoticeDocument[];
  isSample: boolean;
}) {
  return (
    <section id="tai-lieu-moi" className="notice-section">
      <PaperPlane className="paper-plane" />
      <div className="home-container">
        <Reveal className="home-header">
          <div>
            <Heading level={2} type="display-2">
              Vừa được duyệt
            </Heading>
            {isSample && (
              <Text as="p" display="block" type="large" className="mt-2.5">
                Dữ liệu mẫu
              </Text>
            )}
          </div>
          <div className="home-actions">
            {links.map(({ href, label }) => (
              <Button
                key={href}
                variant="ghost"
                size="lg"
                label={label}
                href={href}
                className="more-link h-auto min-h-12 px-3.5 sm:px-6"
              />
            ))}
          </div>
        </Reveal>
        {documents.length === 0 ? (
          <EmptyShelf
            isCard
            headingLevel={3}
            title="Chưa có tài liệu nào được duyệt"
            description="Tài liệu vừa được duyệt sẽ hiện ở đây."
            className="mt-8"
          />
        ) : (
          <Reveal className="notice-grid">
            {documents.map((document) => (
              <Notice key={document.id} document={document} />
            ))}
          </Reveal>
        )}
      </div>
    </section>
  );
}
