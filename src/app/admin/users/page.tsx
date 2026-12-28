import type { Metadata } from "next";
import { AdminUsers } from "@/components/admin/users";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "Tài khoản" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  return <AdminUsers />;
}
