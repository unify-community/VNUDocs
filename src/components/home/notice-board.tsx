import Link from "next/link";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import { PaperPlane } from "@/components/illustrations/paper-plane";
import { Reveal } from "@/components/motion/reveal";
import type { DocumentView } from "@/lib/data";
import { getDocumentIllustration } from "@/lib/document-illustration";
import { stripSamplePrefix } from "@/lib/format";

const links = [
  { href: "/new-documents", label: "Xem tài liệu mới" },
  { href: "/search", label: "Xem tất cả tài liệu" },
];

type NoticeDocument = Pick<DocumentView, "id" | "title" | "type" | "course">;

export function Notice({ document }: { document: NoticeDocument }) {
  const { id, title, type, course } = document;
  return (
    <Link href={`/documents/${id}`} data-tilt-card className="notice">
      <span className="notice-frame">
        <DocumentIllustration
          name={getDocumentIllustration(course.name, type)}
          className="notice-picture"
        />
      </span>
      <span className="notice-body">
        <DocumentTypeTag type={type} />
        <Heading level={3} className="notice-title">
          {stripSamplePrefix(title)}
        </Heading>
        <Text as="p" display="block">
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
          <div className="flex flex-wrap gap-x-6">
            {links.map(({ href, label }) => (
              <TextLink
                key={href}
                href={href}
                type="inherit"
                color="inherit"
                hasUnderline
                className="home-link"
              >
                {label}
              </TextLink>
            ))}
          </div>
        </Reveal>
        {documents.length === 0 ? (
          <EmptyState
            title="Chưa có tài liệu nào được duyệt"
            description="Tài liệu sẽ hiện ở đây sau khi được duyệt."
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
