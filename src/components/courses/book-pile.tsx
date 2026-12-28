import type { CSSProperties, Ref } from "react";
import Link from "next/link";
import { SchoolTag } from "@/components/school-tag";
import { getBookSpine } from "@/lib/book-spine";
import { getCourseSchool } from "@/lib/course-filters";
import type { Course } from "@/lib/types";

/**
 * Chồng sách nằm, mỗi cuốn dẫn tới trang của một môn. Có `documentCounts` thì
 * mỗi cuốn chiếm một hàng và ghi thêm số tài liệu.
 */
export function BookPile({
  courses,
  documentCounts,
  listRef,
}: {
  courses: Pick<Course, "slug" | "code" | "name" | "school" | "scope">[];
  documentCounts?: Readonly<Record<string, number>>;
  listRef?: Ref<HTMLUListElement>;
}) {
  return (
    <ul
      ref={listRef}
      className={`book-pile ${documentCounts ? "book-pile-wide" : ""}`}
    >
      {courses.map((course) => {
        const { slug, code, name } = course;
        const { tone, height } = getBookSpine(slug, name);
        return (
          <li key={slug} style={{ "--length": height } as CSSProperties}>
            <Link
              href={`/courses/${slug}`}
              className={`pile-book book-tone-${tone}`}
            >
              <span className="pile-name">{name}</span>
              <span className="pile-code">
                <SchoolTag school={getCourseSchool(course)} />
                {code}
              </span>
              {documentCounts && (
                <span className="pile-count">
                  {documentCounts[slug]
                    ? `${documentCounts[slug]} tài liệu`
                    : "Chưa có tài liệu"}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
