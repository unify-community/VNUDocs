import type { ReactNode } from "react";
import { SoftGradient } from "@/components/soft-gradient";

/** Dải gradient đầu trang, thấp hơn phần mở đầu của trang chủ. Chừa chỗ cho navbar. */
export function PageBanner({
  children,
  after,
}: {
  children: ReactNode;
  /** Phần trải hết bề ngang dải màu, nằm sau nội dung. */
  after?: ReactNode;
}) {
  return (
    <div className="page-banner">
      <SoftGradient layout="band" fade="bottom" />
      <div className="home-container">{children}</div>
      {after}
    </div>
  );
}
