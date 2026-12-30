import { Suspense } from "react";
import type { Metadata } from "next";
import { Security } from "@/components/admin/security";
import { assertAdminArea } from "@/lib/admin-area";

export const metadata: Metadata = { title: "An ninh" };

/** Khung chỉ hiện nội dung khi đã biết người xem là quản trị viên. */
export const instant = false;

export default async function AdminPage() {
  await assertAdminArea();
  return (
    <Suspense>
      <Security />
    </Suspense>
  );
}
