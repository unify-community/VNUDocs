"use client";

import { useEffect, useRef, type ComponentType, type ReactNode } from "react";
import { notFound, usePathname } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { attachCurrentTab } from "@/components/site/attach-current-tab";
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
import type { AdminSource } from "./mock-admin";

function AdminTabs() {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);
  const { summary } = useAdminData();
  const counts = summary.status === "ready" ? summary.value : null;
  useEffect(() => attachCurrentTab(listRef.current), [pathname]);

  const tabs = [
    { href: "/admin", label: "Tổng quan" },
    {
      href: "/admin/moderation",
      label: "Duyệt bài",
      count: counts?.documentCount,
    },
    {
      href: "/admin/takedown",
      label: "Gỡ bỏ và báo cáo",
      count: counts === null ? 0 : counts.caseCount + counts.reportCount,
    },
    { href: "/admin/users", label: "Tài khoản" },
    { href: "/admin/courses", label: "Môn học" },
    { href: "/admin/requests", label: "Yêu cầu tài liệu" },
    { href: "/admin/announcements", label: "Thông báo" },
  ];
  return (
    <nav aria-label="Khu quản trị" className="tab-bar admin-tabs">
      <ul ref={listRef} className="tab-bar-list">
        {tabs.map(({ href, label, count = 0 }) => (
          <li key={href}>
            <Link
              href={href}
              type="inherit"
              color="inherit"
              aria-current={pathname === href ? "page" : undefined}
              className="tab-bar-item"
            >
              {label}
              {count > 0 && (
                <span className="admin-count">
                  {count}
                  <VisuallyHidden> việc đang chờ</VisuallyHidden>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Khung chờ của cả khu, có đúng chỗ của thanh thẻ và tiêu đề. */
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
      <div className="admin-page">
        <AdminTabs />
        {children}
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
