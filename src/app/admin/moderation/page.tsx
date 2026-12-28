import { Suspense } from "react";
import type { Metadata } from "next";
import { Moderation } from "@/components/admin/moderation";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "Duyệt bài" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  return (
    <Suspense>
      <Moderation />
    </Suspense>
  );
}
