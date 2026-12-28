import type { Metadata } from "next";
import { AdminCourses } from "@/components/admin/courses";
import { assertAdminArea } from "@/lib/admin-area";
import {
  getCourses,
  getPublishedDocumentCounts,
  isSampleData,
} from "@/lib/data";

export const metadata: Metadata = { title: "Môn học" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  if (isSampleData) return <AdminCourses source={null} />;
  const [courses, counts] = await Promise.all([
    getCourses(),
    getPublishedDocumentCounts(),
  ]);
  return <AdminCourses source={{ courses, counts }} />;
}
