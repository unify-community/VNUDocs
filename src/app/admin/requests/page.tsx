import type { Metadata } from "next";
import { AdminRequests } from "@/components/admin/requests";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "Môn đang thiếu tài liệu" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default function AdminPage() {
  assertAdminArea();
  return <AdminRequests />;
}
