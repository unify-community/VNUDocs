import type { Metadata } from "next";
import { AdminDataProvider } from "@/components/admin/admin-data";
import { AdminFrame } from "@/components/admin/admin-frame";
import { SiteShell } from "@/components/site/site-shell";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s | Quản trị VNUDocs" },
  robots: { index: false, follow: false },
};

async function loadSource() {
  const data = await import("@/lib/data");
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
    isSample: data.isSampleData,
  };
}

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  assertAdminArea();
  return (
    <SiteShell>
      <AdminDataProvider source={await loadSource()}>
        <AdminFrame>{children}</AdminFrame>
      </AdminDataProvider>
    </SiteShell>
  );
}
