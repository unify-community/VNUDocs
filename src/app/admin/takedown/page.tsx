import { Suspense } from "react";
import type { Metadata } from "next";
import { Takedowns } from "@/components/admin/takedowns";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "Gỡ bỏ và báo cáo" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  return (
    <Suspense>
      <Takedowns />
    </Suspense>
  );
}
