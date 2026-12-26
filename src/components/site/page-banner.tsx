import type { ReactNode } from "react";
import { SoftGradient } from "@/components/soft-gradient";

/** Dải gradient đầu trang, thấp hơn phần mở đầu của trang chủ. Chừa chỗ cho navbar. */
export function PageBanner({ children }: { children: ReactNode }) {
  return (
    <div className="page-banner">
      <SoftGradient layout="band" />
      <div className="home-container">{children}</div>
    </div>
  );
}
