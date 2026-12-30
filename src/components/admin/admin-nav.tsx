"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { Icon } from "@astryxdesign/core/Icon";
import { Link } from "@astryxdesign/core/Link";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import {
  BookIcon,
  ChartIcon,
  FlagIcon,
  LetterIcon,
  MegaphoneIcon,
  RequestIcon,
  ReviewIcon,
  ShieldIcon,
  UsersIcon,
} from "@/themes/vnudocs/icons";
import { useAdminData } from "./admin-context";

const PANEL_ID = "admin-nav-panel";

const Count = ({ value }: { value: number }) =>
  value > 0 && (
    <span className="admin-count">
      {value}
      <VisuallyHidden> việc đang chờ</VisuallyHidden>
    </span>
  );

/** Cột mục bên trái. Trên điện thoại là một nút, bấm mới mở. */
export function AdminNav() {
  const pathname = usePathname();
  const { summary } = useAdminData();
  const [isOpen, setIsOpen] = useState(false);
  const counts = summary.status === "ready" ? summary.value : null;

  const groups = [
    {
      title: "Chung",
      links: [{ href: "/admin", label: "Tổng quan", LinkIcon: ChartIcon }],
    },
    {
      title: "Nội dung",
      links: [
        {
          href: "/admin/moderation",
          label: "Duyệt bài",
          LinkIcon: ReviewIcon,
          count: counts?.documentCount,
        },
        {
          href: "/admin/takedown",
          label: "Gỡ bỏ và báo cáo",
          LinkIcon: FlagIcon,
          count: counts === null ? 0 : counts.caseCount + counts.reportCount,
        },
        { href: "/admin/courses", label: "Môn học", LinkIcon: BookIcon },
        {
          href: "/admin/requests",
          label: "Yêu cầu tài liệu",
          LinkIcon: RequestIcon,
        },
      ],
    },
    {
      title: "Người dùng",
      links: [
        { href: "/admin/users", label: "Tài khoản", LinkIcon: UsersIcon },
        {
          href: "/admin/feedback",
          label: "Thư góp ý",
          LinkIcon: LetterIcon,
          count: counts?.feedbackCount,
        },
        {
          href: "/admin/announcements",
          label: "Thông báo",
          LinkIcon: MegaphoneIcon,
        },
      ],
    },
    {
      title: "Hệ thống",
      links: [
        { href: "/admin/security", label: "An ninh", LinkIcon: ShieldIcon },
      ],
    },
  ];
  const links: {
    href: string;
    label: string;
    LinkIcon: typeof ChartIcon;
    count?: number;
  }[] = groups.flatMap((group) => group.links);
  const current = links.find(({ href }) => href === pathname);
  const CurrentIcon = current?.LinkIcon ?? ChartIcon;
  const total = links.reduce((sum, { count = 0 }) => sum + count, 0);

  return (
    <nav
      aria-label="Khu quản trị"
      data-open={isOpen || undefined}
      onKeyDown={({ key }) => {
        if (key === "Escape") setIsOpen(false);
      }}
      className="admin-nav"
    >
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={PANEL_ID}
        onClick={() => setIsOpen(!isOpen)}
        className="admin-nav-toggle"
      >
        <CurrentIcon aria-hidden className="size-6" />
        <span>
          <VisuallyHidden>Đổi mục, đang ở </VisuallyHidden>
          {current?.label ?? "Quản trị"}
        </span>
        <Count value={total} />
        <Icon icon="chevronDown" />
      </button>
      <div id={PANEL_ID} className="admin-nav-panel">
        {groups.map(({ title, links: items }) => (
          <div key={title}>
            <p className="admin-nav-title">{title}</p>
            <ul>
              {(items as typeof links).map(
                ({ href, label, LinkIcon, count = 0 }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      type="inherit"
                      color="inherit"
                      aria-current={pathname === href ? "page" : undefined}
                      onClick={() => setIsOpen(false)}
                      className="admin-nav-link"
                    >
                      <span className="admin-nav-row">
                        <LinkIcon aria-hidden className="size-6 shrink-0" />
                        {label}
                        <Count value={count} />
                      </span>
                    </Link>
                  </li>
                ),
              )}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
}
