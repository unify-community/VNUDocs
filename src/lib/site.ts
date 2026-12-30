import type { Metadata } from "next";

/** Địa chỉ gốc của web, dùng cho link chuẩn, ảnh xem trước và sitemap. */
export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
);

export const siteDescription =
  "Kho tài liệu học tập mở cho mọi người, tổng hợp từ nhiều nguồn và do sinh viên Đại học Quốc gia Hà Nội (VNU) đóng góp.";

export const toCoursePath = (slug: string) =>
  `/courses/${encodeURIComponent(slug)}`;
export const toDocumentPath = (id: string) =>
  `/documents/${encodeURIComponent(id)}`;

/**
 * Tiêu đề, mô tả và địa chỉ chuẩn của một trang công khai. Bộ lọc trên URL
 * không thuộc địa chỉ chuẩn. Không khai openGraph ở đây, vì sẽ làm mất ảnh xem
 * trước kế thừa từ thư mục cha; Next tự lấy tiêu đề và mô tả cho thẻ chia sẻ.
 */
export const createPageMetadata = ({
  title,
  description,
  path,
}: {
  title: Metadata["title"];
  description: string;
  path: string;
}): Metadata => ({
  title,
  description,
  alternates: { canonical: path },
});
