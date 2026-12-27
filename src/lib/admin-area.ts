import { notFound } from "next/navigation";

/**
 * Khu quản trị chỉ mở ở bản phát triển có tài khoản mẫu. Chỗ duy nhất kiểm tra
 * ở server: khi có API quản trị thì thay bằng kiểm tra quyền thật tại đây.
 */
export const isAdminAreaOpen =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_MOCK_SESSION === "true";

/** Gọi trước khi đọc bất kỳ dữ liệu quản trị nào. */
export function assertAdminArea() {
  if (!isAdminAreaOpen) notFound();
}
