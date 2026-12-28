import Link from "next/link";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { DocumentCover } from "./document-cover";
import { SchoolTag } from "@/components/school-tag";
import type { DocumentView } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";
import { tiltCard } from "@/components/motion/play-props";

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
        {documents.map((document) => {
          const { id, title, type, course } = document;
          return (
            <li key={id}>
              <Link
                href={`/documents/${id}`}
                {...tiltCard}
                className="related-card"
              >
                <DocumentCover
                  hasPageCount
                  isByType
                  document={document}
                  className="related-frame"
                />
                <span className="related-body">
                  <DocumentTypeTag type={type} />
                  <span className="related-title">
                    {stripSamplePrefix(title)}
                  </span>
                  {/* Môn trùng tên ở trường khác thì ghi mã để phân biệt. */}
                  {course.slug !== courseSlug && (
                    <Text color="secondary" className="tagged-line">
                      <SchoolTag school={course.school} />
                      {course.code}
                    </Text>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
