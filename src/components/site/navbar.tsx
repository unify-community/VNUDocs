"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenuDivider } from "@astryxdesign/core/DropdownMenu";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { Glass } from "@/components/glass/glass";
import { NoticeBell } from "@/components/notices/notice-bell";
import { NoticeBoard } from "@/components/notices/notice-board";
import { useNoticeCenter } from "@/components/notices/use-notice-center";
import {
  BookIcon,
  NewIcon,
  TrophyIcon,
  UploadIcon,
  UserIcon,
} from "@/themes/vnudocs/icons";
import { useSession } from "@/lib/session/session-provider";
import {
  AccountItems,
  AccountMenu,
  GlassMenu,
  MenuAction,
  MenuLink,
} from "./account-menu";
import { Logo } from "./logo";
import { LoginInvite } from "./login-invite";
import { QuickSearch } from "./quick-search";
import { UploadButton, uploadLabel, useUpload } from "./upload-button";

const links = [
  { label: "Môn học", href: "/courses", icon: BookIcon },
  { label: "Tài liệu mới", href: "/new-documents", icon: NewIcon },
  { label: "Bảng xếp hạng", href: "/leaderboard", icon: TrophyIcon },
];

/** "true" khi đang ở trang con, ví dụ trang của một môn. */
function getCurrent(pathname: string, href: string) {
  if (pathname === href) return "page";
  return pathname.startsWith(`${href}/`) ? "true" : undefined;
}

/** Hai vạch, xoay thành dấu đóng khi menu đang mở. */
const MenuGlyph = () => (
  <svg viewBox="0 0 24 24" aria-hidden className="menu-glyph size-6">
    <path d="M4 8.5H20" />
    <path d="M4 15.5H20" />
  </svg>
);

const isApplePlatform = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

export function Navbar() {
  const session = useSession();
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const menuUpload = useUpload();
  const notices = useNoticeCenter();
  const openSearch = () => setIsSearchOpen(true);
  const openLogin = () => setIsLoginOpen(true);
  // Lỗi mạng không có nghĩa là khách, nên mời thử lại thay vì đăng nhập.
  const loginItem = session.hasFailed
    ? { label: "Tải lại tài khoản", onClick: session.retry }
    : { label: "Đăng nhập", onClick: openLogin };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const hasModifier = isApplePlatform() ? event.metaKey : event.ctrlKey;
      if (!hasModifier || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      // Không mở chồng lên một cửa sổ nổi khác.
      if (document.querySelector("dialog[open]") === null)
        setIsSearchOpen(true);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <Glass
        as="header"
        variant="lens"
        className="site-header fixed z-40 mx-auto rounded-full sm:w-fit"
      >
        <HStack
          as="nav"
          aria-label="Điều hướng chính"
          vAlign="center"
          className="site-nav py-1.5 pr-1.5 pl-4 md:pl-5"
        >
          <Link
            href="/"
            type="inherit"
            color="inherit"
            aria-label="VNUDocs, về trang chủ"
            className="nav-logo mr-auto inline-flex min-h-11 min-w-11 items-center sm:mr-1"
          >
            <span className="nav-brand">
              <Logo hasLeaves className="h-8" />
              <span aria-hidden className="nav-wordmark">
                VNUDocs
              </span>
            </span>
          </Link>

          <HStack className="nav-tabs hidden lg:flex">
            {links.map(({ label, href }) => (
              <Button
                key={href}
                variant="ghost"
                label={label}
                href={href}
                aria-current={getCurrent(pathname, href)}
                className="nav-tab nav-item h-11.5 px-4"
              />
            ))}
          </HStack>

          <Button
            variant="ghost"
            label="Tìm nhanh"
            icon={<Icon icon="search" />}
            aria-haspopup="dialog"
            onClick={openSearch}
            className="nav-tab nav-item hidden h-11.5 px-4 lg:flex"
          />

          <HStack vAlign="center" className="hidden lg:flex">
            <NoticeBell center={notices} />
            {session.user === null ? (
              <Button
                variant="ghost"
                {...loginItem}
                aria-haspopup={session.hasFailed ? undefined : "dialog"}
                className="nav-tab nav-item h-11.5 px-4"
              />
            ) : (
              <AccountMenu session={session} user={session.user} />
            )}
          </HStack>

          <UploadButton className="nav-upload nav-item h-11.5 lg:ml-1 lg:px-5" />

          <IconButton
            variant="ghost"
            size="lg"
            label="Tìm nhanh"
            icon={<Icon icon="search" />}
            aria-haspopup="dialog"
            onClick={openSearch}
            className="size-11 lg:hidden"
          />
          <HStack className="lg:hidden">
            <NoticeBell center={notices} />
          </HStack>
          <HStack className="lg:hidden">
            <GlassMenu
              label="Menu"
              className="nav-menu"
              renderTrigger={(props) => (
                <IconButton
                  variant="ghost"
                  size="lg"
                  label="Menu"
                  icon={<MenuGlyph />}
                  className="menu-toggle size-11.5"
                  {...props}
                />
              )}
            >
              {links.map((link) => (
                <MenuLink
                  key={link.href}
                  {...link}
                  current={getCurrent(pathname, link.href)}
                />
              ))}
              {menuUpload.href === undefined ? (
                <MenuAction
                  label={uploadLabel}
                  icon={UploadIcon}
                  onClick={menuUpload.openInvite}
                  className="menu-upload"
                />
              ) : (
                <MenuLink
                  label={uploadLabel}
                  icon={UploadIcon}
                  href={menuUpload.href}
                  className="menu-upload"
                />
              )}
              <DropdownMenuDivider />
              {session.user === null ? (
                <MenuAction icon={UserIcon} {...loginItem} />
              ) : (
                <AccountItems session={session} />
              )}
            </GlassMenu>
          </HStack>
        </HStack>
      </Glass>

      <QuickSearch isOpen={isSearchOpen} onOpenChange={setIsSearchOpen} />
      <NoticeBoard center={notices} />
      <LoginInvite
        isOpen={isLoginOpen}
        onOpenChange={setIsLoginOpen}
        title="Đăng nhập VNUDocs"
      >
        Dùng email VNU để đóng góp, bình chọn và yêu cầu tài liệu. Tìm, xem và
        tải xuống không cần đăng nhập.
      </LoginInvite>
      {menuUpload.invite}
    </>
  );
}
