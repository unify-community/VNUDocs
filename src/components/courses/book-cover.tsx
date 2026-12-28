import type { CSSProperties } from "react";
import Link from "next/link";
import { SchoolTag } from "@/components/school-tag";
import { getBookSpine } from "@/lib/book-spine";
import { getCourseSchool } from "@/lib/course-filters";
import type { Course } from "@/lib/types";
import { poke } from "@/components/motion/play-props";

/** Càng nhiều tài liệu thì càng nhiều tờ giấy lòi ra, từ 1 tới 5 tờ. */
const MAX_PAPERS = 5;
/** Số kiểu họa tiết bìa, xem `.book-motif-*` trong courses.css. */
const MOTIF_COUNT = 4;

export type BookCoverCourse = Pick<
  Course,
  "slug" | "code" | "name" | "aliases" | "school" | "scope"
>;

interface BookCoverProps {
  course: BookCoverCourse;
  documentCount: number;
  /** "large" là hình trang trí đầu trang môn học, không phải liên kết. */
  size?: "normal" | "large";
  /** Bản lặp của một cuốn đã có trên trang: bàn phím bỏ qua. */
  isRepeat?: boolean;
}

/** Bìa sách của một môn, cùng màu với gáy sách trên kệ ở trang chủ. */
export function BookCover({
  course,
  documentCount,
  size = "normal",
  isRepeat = false,
}: BookCoverProps) {
  const { slug, code, name, aliases } = course;
  const { tone, height } = getBookSpine(slug, name);
  const className = `book-cover book-tone-${tone} book-motif-${height % MOTIF_COUNT}`;
  const count = Math.min(documentCount, MAX_PAPERS);
  // Tờ cao nhất vẽ trước để nằm sau cùng.
  const papers = Array.from({ length: count }, (_, index) => (
    <span
      key={index}
      aria-hidden
      className="book-paper"
      style={{ "--sheet": count - 1 - index } as CSSProperties}
    />
  ));

  if (size === "large") {
    return (
      <div aria-hidden {...poke} className={`${className} book-cover-large`}>
        {papers}
        <span className="book-face">
          <span className="book-name">{name}</span>
          <span className="book-foot">{aliases[0] ?? code}</span>
        </span>
      </div>
    );
  }
  return (
    <Link
      href={`/courses/${slug}`}
      prefetch={isRepeat ? false : undefined}
      tabIndex={isRepeat ? -1 : undefined}
      className={className}
    >
      {papers}
      <span className="book-face">
        <span className="book-name">{name}</span>
        <span className="book-foot">
          <SchoolTag school={getCourseSchool(course)} />
        </span>
        <span className="book-code">{code}</span>
        <span className="book-count">
          {documentCount === 0
            ? "Chưa có tài liệu"
            : `${documentCount} tài liệu`}
        </span>
      </span>
    </Link>
  );
}
