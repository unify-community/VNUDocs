import type { Metadata } from "next";
import { AdminOverview } from "@/components/admin/overview";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "Việc cần làm" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  return <AdminOverview />;
}
