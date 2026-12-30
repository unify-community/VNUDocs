import type { Metadata } from "next";
import { AdminAnnouncements } from "@/components/admin/announcements";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "Thông báo" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  return <AdminAnnouncements />;
}
