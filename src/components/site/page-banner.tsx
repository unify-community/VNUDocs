import type { ReactNode } from "react";
import { SoftGradient } from "@/components/soft-gradient";

/**
 * Dải gradient đầu trang, thấp hơn phần mở đầu của trang chủ. Chừa chỗ cho
 * navbar. "dusk" là nền tím đậm chữ trắng, chỉ dùng cho bảng xếp hạng.
 */
export function PageBanner({
  layout = "band",
  children,
}: {
  layout?: "band" | "dusk";
  children: ReactNode;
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
    </div>
  );
}
