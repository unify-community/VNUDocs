import Image from "next/image";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import { getBookSpine, type SpineTone } from "@/lib/book-spine";
import type { DocumentView } from "@/lib/data";
import { getDocumentIllustration } from "@/lib/document-illustration";
import { stripSamplePrefix } from "@/lib/format";
import type { DocumentType } from "@/lib/types";

const typeTones: Record<DocumentType, SpineTone> = {
  exam: "coral",
  slide: "sky",
  lab: "plum",
  note: "butter",
};

function getTone(
  { type, course }: Pick<DocumentView, "type" | "course">,
  isByType: boolean,
): SpineTone {
  if (isByType) return typeTones[type];
  const { tone } = getBookSpine(course.slug, course.name);
  // Trang giấy màu trắng, đặt trên nền trắng thì chìm mất.
  return tone === "white" ? "lilac" : tone;
}

/** Trang đầu vẽ tạm, dùng tới khi tài liệu có `previewUrl`. */
function DrawnPage({
  document: { title, type, course },
  isByType,
}: {
  document: Pick<DocumentView, "title" | "type" | "course">;
  isByType: boolean;
}) {
  return (
    <>
      <span className="cover-title">{stripSamplePrefix(title)}</span>
      <DocumentIllustration
        name={isByType ? type : getDocumentIllustration(course.name, type)}
        className="cover-drawing"
      />
      <span className="cover-lines" />
    </>
  );
}

/**
 * Ảnh của một tài liệu: trang đầu nằm trên hai tờ giấy, nền theo màu của môn hoặc của loại.
 * Khung cắt phần dưới của trang nên tài liệu dọc hay ngang đều vừa.
 */
export function DocumentCover({
  document,
  className,
  isByType = false,
  hasPageCount = false,
}: {
  document: Pick<
    DocumentView,
    "title" | "type" | "course" | "pageCount" | "previewUrl"
  >;
  className: string;
  /** Màu và hình theo loại tài liệu, cho danh sách có nhiều tài liệu cùng môn. */
  isByType?: boolean;
  hasPageCount?: boolean;
}) {
  const { type, pageCount, previewUrl } = document;
  return (
    <span
      className={`cover book-tone-${getTone(document, isByType)} ${className}`}
    >
      <span aria-hidden className="cover-art">
        <span
          className={
            type === "slide" ? "cover-pages cover-wide" : "cover-pages"
          }
        >
          <span className="cover-sheet" />
          <span className="cover-sheet" />
          <span className="cover-page">
            {previewUrl ? (
              <Image
                src={previewUrl}
                alt=""
                fill
                unoptimized
                className="cover-image"
              />
            ) : (
              <DrawnPage document={document} isByType={isByType} />
            )}
          </span>
        </span>
      </span>
      {hasPageCount && pageCount !== null && (
        <span className="cover-count">{pageCount} trang</span>
      )}
    </span>
  );
}
