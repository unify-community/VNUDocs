import { cache } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { siteUrl } from "./site";

/** Layout và trang cùng gọi, nên một lượt mở trang chỉ hỏi cơ sở dữ liệu một lần. */
const isAdminRequest = cache(async () => {
  const request = new Request(siteUrl, { headers: await headers() });
  const { checkAdmin } = await import("./server/check-admin");
  return checkAdmin(request);
});

/**
 * Gọi trước khi đọc bất kỳ dữ liệu quản trị nào. Không phải quản trị viên thì
 * hiện trang 404. Chế độ mẫu do khung quản trị kiểm tra theo vai đang chọn.
 */
export async function assertAdminArea() {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
  ) {
    return;
  }
  if (!(await isAdminRequest())) notFound();
}
