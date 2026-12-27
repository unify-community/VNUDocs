import Link from "next/link";
import { getBookSpine } from "@/lib/book-spine";
import type { Course } from "@/lib/types";

const MAX_PAPERS = 5;

interface BookCoverProps {
  course: Pick<Course, "slug" | "code" | "name" | "aliases">;
  documentCount: number;
  /** "large" là hình trang trí đầu trang môn học, không phải liên kết. */
  size?: "normal" | "large";
}

/** Bìa sách của một môn, cùng màu với gáy sách trên kệ ở trang chủ. */
export function BookCover({
  course: { slug, code, name, aliases },
  documentCount,
  size = "normal",
}: BookCoverProps) {
  const className = `book-cover book-tone-${getBookSpine(slug, name).tone}`;
  const papers = Array.from(
    { length: Math.min(documentCount, MAX_PAPERS) },
    (_, index) => <span key={index} aria-hidden className="book-paper" />,
  );

  if (size === "large") {
    return (
      <div aria-hidden className={`${className} book-cover-large`}>
        {papers}
        <span className="book-face">
          <span className="book-name">{name}</span>
          <span className="book-foot">{aliases[0] ?? code}</span>
        </span>
      </div>
    );
  }
  return (
    <Link href={`/courses/${slug}`} data-tilt-card className={className}>
      {papers}
      <span className="book-face">
        <span className="book-name">{name}</span>
        <span className="book-foot book-code">{code}</span>
        <span className="book-count">{documentCount} tài liệu</span>
      </span>
    </Link>
  );
}
