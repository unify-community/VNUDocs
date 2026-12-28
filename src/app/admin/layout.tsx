import type { Metadata } from "next";
import { AdminFrame } from "@/components/admin/admin-frame";
import { SiteShell } from "@/components/site/site-shell";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s | Quản trị VNUDocs" },
  robots: { index: false, follow: false },
};

/** Chỉ gọi ở chế độ mẫu. Dữ liệu thật do từng trang đọc qua API quản trị. */
async function loadSampleSource() {
  if (
    process.env.NODE_ENV !== "development" ||
    process.env.NEXT_PUBLIC_MOCK_SESSION !== "true"
  )
    return null;
  const data = await import("@/lib/data/sample");
  const [documents, reports, takedowns, users, courses, missingCourses] =
    await Promise.all([
      data.getAllAdminDocuments(),
      data.getAdminReports(),
      data.getAdminTakedowns(),
      data.getAdminUsers(),
      data.getCourses(),
      data.getAdminMissingCourses(),
    ]);
  return {
    documents,
    reports,
    takedowns,
    users,
    courses,
    missingCourses,
  };
}

/** Phải biết người xem có quyền rồi mới dựng khung. */
export const instant = false;

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await assertAdminArea();
  // Viết thẳng điều kiện môi trường để bản production bỏ hẳn nhánh này.
  const source = await loadSampleSource();
  return (
    <SiteShell>
      <AdminFrame source={source}>{children}</AdminFrame>
    </SiteShell>
  );
}
