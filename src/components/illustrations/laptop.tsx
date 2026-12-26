import { BinaryTree } from "./binary-tree";

/** Hình minh họa một trang tài liệu đang mở, không có gì bấm được. */
export function Laptop() {
  return (
    <div
      role="img"
      aria-label="Hình minh họa: laptop đang mở một tài liệu ghi chú về cây nhị phân tìm kiếm"
      className="laptop"
    >
      <div className="laptop-lid">
        <div className="laptop-screen">
          <div className="laptop-bar">
            <span className="laptop-file">Ghi chú độ phức tạp thuật toán</span>
            <span className="laptop-pill">Tải xuống</span>
          </div>
          <div className="laptop-body">
            <div className="laptop-pages">
              <span />
              <span />
              <span />
            </div>
            <div className="laptop-sheet">
              <span className="laptop-title">Cây nhị phân tìm kiếm</span>
              <BinaryTree className="laptop-tree" />
              <span className="laptop-note">
                Cây cân bằng: tìm kiếm mất O(log n)
              </span>
            </div>
          </div>
        </div>
      </div>
      <div className="laptop-base" />
    </div>
  );
}
