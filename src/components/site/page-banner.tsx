import type { ReactNode } from "react";

/** Phần đầu trang, nằm thẳng trên nền gradient chung. Chừa chỗ cho navbar. */
export function PageBanner({
  children,
  art,
  after,
}: {
  children: ReactNode;
  /** Hình trang trí ở góc phải dưới, chỉ hiện khi đủ rộng. */
  art?: ReactNode;
  /** Phần trải hết bề ngang trang, nằm sau nội dung. */
  after?: ReactNode;
}) {
  return (
    <div className="page-banner">
      <div className="home-container">
        {children}
        {art !== undefined && <div className="banner-art">{art}</div>}
      </div>
      {after}
    </div>
  );
}
