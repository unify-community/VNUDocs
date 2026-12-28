import type { DocumentType } from "@/lib/types";
import { BinaryTree } from "./binary-tree";
import { DocumentIllustration } from "./document-illustration";
import { LaptopDeck } from "./laptop-deck";

const pages: {
  type: DocumentType;
  file: string;
  title: string;
  note: string;
}[] = [
  {
    type: "note",
    file: "Ghi chú cây nhị phân",
    title: "Cây nhị phân tìm kiếm",
    note: "Cây cân bằng: tìm kiếm mất O(log n)",
  },
  {
    type: "exam",
    file: "Đề luyện thi cuối kỳ",
    title: "Đề thi cuối kỳ",
    note: "Bấm giờ, làm thử rồi mới xem đáp án",
  },
  {
    type: "slide",
    file: "Slide bài giảng",
    title: "Đọc biểu đồ",
    note: "Đọc tên trục và đơn vị trước khi so các cột",
  },
  {
    type: "lab",
    file: "Lab vòng lặp và mảng",
    title: "Vòng lặp và mảng",
    note: "Chạy thử từng bước, sửa lỗi rồi nộp",
  },
];

/** Hình minh họa một trang tài liệu đang mở, không có gì bấm được. */
export function Laptop({ active }: { active: DocumentType }) {
  return (
    <div
      role="img"
      aria-label="Hình minh họa: laptop đang mở một tài liệu học tập"
      className="laptop"
      data-tilt
    >
      <div className="laptop-lid">
        <span className="laptop-camera" />
        <div className="laptop-screen">
          <div className="laptop-bar">
            <span className="laptop-files">
              {pages.map(({ type, file }) => (
                <span
                  key={type}
                  data-active={type === active}
                  className="laptop-page"
                >
                  {file}
                </span>
              ))}
            </span>
            <span className="laptop-pill">Tải xuống</span>
          </div>
          <div className="laptop-body">
            <div className="laptop-thumbs">
              {pages.map(({ type }) => (
                <span key={type} data-active={type === active}>
                  <DocumentIllustration name={type} />
                </span>
              ))}
            </div>
            <div className="laptop-sheet">
              {pages.map(({ type, title, note }) => (
                <div
                  key={type}
                  data-active={type === active}
                  className="laptop-page"
                >
                  <span className="laptop-title">{title}</span>
                  {type === "note" ? (
                    <BinaryTree className="laptop-picture" />
                  ) : (
                    <DocumentIllustration
                      name={type}
                      className="laptop-picture laptop-scene"
                    />
                  )}
                  <span className="laptop-note">{note}</span>
                </div>
              ))}
            </div>
          </div>
          <span className="laptop-glare" data-glare />
        </div>
      </div>
      <LaptopDeck />
    </div>
  );
}
