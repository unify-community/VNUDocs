import type { ReactNode } from "react";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";

/**
 * Khung chờ là chính nội dung sắp hiện, chỉ bị che chữ, nên chiếm đúng chỗ và
 * trang không nhảy. Phần nào hiện thành khối xám thì khai báo trong site.css.
 */
export function LoadingCopy({ children }: { children: ReactNode }) {
  return (
    <>
      <VisuallyHidden>Đang tải</VisuallyHidden>
      <div inert className="loading-copy">
        {children}
      </div>
    </>
  );
}
