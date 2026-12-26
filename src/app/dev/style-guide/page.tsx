import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Bảng mẫu giao diện" };

/** Trang nội bộ để xem thử giao diện. Bản production luôn trả 404. */
export default async function StyleGuidePage() {
  if (process.env.NODE_ENV !== "development") notFound();
  const { StyleGuide } = await import("./_components/style-guide");
  return <StyleGuide />;
}
