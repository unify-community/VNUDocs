import type { CSSProperties } from "react";
import Link from "next/link";
import { getBookSpine } from "@/lib/book-spine";
import type { Course } from "@/lib/types";

/** Chồng sách nằm, mỗi cuốn dẫn tới trang của một môn. */
export function BookPile({
  courses,
}: {
  courses: Pick<Course, "slug" | "code" | "name">[];
}) {
  return (
    <ul className="book-pile">
      {courses.map(({ slug, code, name }) => {
        const { tone, height } = getBookSpine(slug, name);
        return (
          <li key={slug} style={{ "--length": height } as CSSProperties}>
            <Link
              href={`/courses/${slug}`}
              className={`pile-book book-tone-${tone}`}
            >
              <span className="pile-name">{name}</span>
              <span className="pile-code">{code}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
