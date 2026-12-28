import type { Metadata } from "next";
import { AdminRequests } from "@/components/admin/requests";
import { assertAdminArea } from "@/lib/admin-area";
import { getPublishedDocumentCounts, isSampleData } from "@/lib/data";

export const metadata: Metadata = { title: "Môn đang thiếu tài liệu" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  const counts = isSampleData ? null : await getPublishedDocumentCounts();
  return <AdminRequests counts={counts} />;
}
