import type { ReactNode } from "react";
import { SoftGradient } from "@/components/soft-gradient";

/**
 * Dải gradient đầu trang, thấp hơn phần mở đầu của trang chủ. Chừa chỗ cho
 * navbar. "dusk" là nền tím đậm chữ trắng, chỉ dùng cho bảng xếp hạng.
 */
export function PageBanner({
  layout = "band",
  children,
  after,
}: {
  layout?: "band" | "dusk";
  children: ReactNode;
  /** Phần trải hết bề ngang dải màu, nằm sau nội dung. */
  after?: ReactNode;
}) {
  return (
    <div
      className={
        layout === "dusk"
          ? "page-banner page-banner-dusk on-dark"
          : "page-banner"
      }
    >
      <SoftGradient layout={layout} />
      <div className="home-container">{children}</div>
      {after}
    </div>
  );
}
