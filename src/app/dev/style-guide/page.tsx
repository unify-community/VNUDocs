import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Bảng mẫu giao diện" };

/** Trang nội bộ để xem thử giao diện. Bản production luôn trả 404. */
export default async function StyleGuidePage() {
  // Import nằm trong nhánh điều kiện thì build mới bỏ hẳn các mẫu khỏi trình duyệt.
  if (process.env.NODE_ENV === "development") {
    const { StyleGuide } = await import("./_components/style-guide");
    return <StyleGuide />;
  }
  notFound();
}
