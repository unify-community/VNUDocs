import type { Metadata } from "next";
import { AdminCourses } from "@/components/admin/courses";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "Môn học" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default function AdminPage() {
  assertAdminArea();
  return <AdminCourses />;
}
