"use client";

import type { ComponentType, ReactNode } from "react";
import { notFound, usePathname } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { ErrorMessage } from "@/components/site/error-message";
import {
  MembersArt,
  ReportArt,
  ReviewArt,
  ShieldArt,
} from "@/components/illustrations/admin-art";
import { useSession } from "@/lib/session/session-provider";
import { useAdminData } from "./admin-context";
import { AdminDataProvider } from "./admin-data";
import { AdminNav } from "./admin-nav";
import type { AdminSource } from "./mock-admin";

/** Khung chờ của cả khu, có đúng chỗ của thanh mục và tiêu đề. */
export function AdminLoading() {
  return (
    <div className="admin-page">
      <VisuallyHidden>Đang tải</VisuallyHidden>
      <div aria-hidden className="admin-skeleton">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

/** Chỉ quản trị viên mở được, người khác thấy trang 404. */
export function AdminFrame({
  source,
  children,
}: {
  /** Dữ liệu mẫu, null khi đọc từ API. */
  source: AdminSource | null;
  children: ReactNode;
}) {
  const { isReady, isAdmin, hasFailed, retry } = useSession();
  if (hasFailed) return <ErrorMessage onRetry={retry} />;
  if (!isReady) return <AdminLoading />;
  if (!isAdmin) notFound();
  return (
    <AdminDataProvider source={source}>
      <div className="admin-page admin-shell">
        <AdminNav />
        <div className="admin-content">{children}</div>
      </div>
    </AdminDataProvider>
  );
}

const headerArt: Record<string, ComponentType | undefined> = {
  "/admin/moderation": ReviewArt,
  "/admin/takedown": ShieldArt,
  "/admin/users": MembersArt,
  "/admin/courses": ReviewArt,
  "/admin/requests": ReportArt,
  "/admin/announcements": ReviewArt,
  "/admin/feedback": MembersArt,
  "/admin/security": ShieldArt,
};

/** Tiêu đề trang, kèm một lần ghi "Dữ liệu mẫu". */
export function AdminHeader({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  const { isSample } = useAdminData();
  const Art = headerArt[usePathname()];
  return (
    <div className="admin-header">
      <Heading level={1} type="display-2">
        {title}
      </Heading>
      {children}
      {isSample && (
        <Text color="secondary" className="admin-sample">
          Dữ liệu mẫu
        </Text>
      )}
      {Art !== undefined && <Art />}
    </div>
  );
}
