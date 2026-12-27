import Link from "next/link";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import type { DocumentView } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";

export function RelatedDocuments({
  documents,
  courseSlug,
  isSample,
}: {
  documents: DocumentView[];
  courseSlug: string;
  isSample: boolean;
}) {
  return (
    <section aria-labelledby="cung-mon" className="related">
      <div className="related-head">
        <Heading level={2} id="cung-mon" type="display-3">
          Cùng môn này
        </Heading>
        {isSample && <Text color="secondary">Dữ liệu mẫu</Text>}
      </div>
      <ul className="related-grid">
        {documents.map(({ id, title, type, course }) => (
          <li key={id}>
            <Link
              href={`/documents/${id}`}
              data-tilt-card
              className="related-card"
            >
              <span className="related-frame">
                <DocumentIllustration name={type} className="related-picture" />
              </span>
              <span className="related-body">
                <DocumentTypeTag type={type} />
                <span className="related-title">
                  {stripSamplePrefix(title)}
                </span>
                {/* Môn trùng tên ở trường khác thì ghi mã để phân biệt. */}
                {course.slug !== courseSlug && (
                  <Text color="secondary">{course.code}</Text>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
