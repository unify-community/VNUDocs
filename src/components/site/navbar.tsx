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
import { useSession } from "@/lib/session/session-provider";
import {
  AccountItems,
  AccountMenu,
  GlassMenu,
  MenuAction,
  MenuLink,
} from "./account-menu";
import { attachNavPill } from "./attach-nav-pill";
import { Logo } from "./logo";
import { LoginInvite } from "./login-invite";
import { QuickSearch } from "./quick-search";
import { UploadButton, uploadLabel, useUpload } from "./upload-button";

const links = [
  { label: "Môn học", href: "/courses" },
  { label: "Tài liệu mới", href: "/new-documents" },
  { label: "Bảng xếp hạng", href: "/leaderboard" },
];

/** "true" khi đang ở trang con, ví dụ trang của một môn. */
function getCurrent(pathname: string, href: string) {
  if (pathname === href) return "page";
  return pathname.startsWith(`${href}/`) ? "true" : undefined;
}

const isApplePlatform = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

export function Navbar() {
  const session = useSession();
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const menuUpload = useUpload();
  const openSearch = () => setIsSearchOpen(true);
  const openLogin = () => setIsLoginOpen(true);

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
          ref={attachNavPill}
          aria-label="Điều hướng chính"
          vAlign="center"
          className="site-nav py-1.5 pr-1.5 pl-4 md:pl-5"
        >
          <span aria-hidden className="nav-pill">
            <span className="nav-pill-face" />
          </span>
          <Link
            href="/"
            type="inherit"
            color="inherit"
            aria-label="VNUDocs, về trang chủ"
            className="nav-logo mr-auto inline-flex min-h-11 min-w-11 items-center sm:mr-1"
          >
            <Logo className="h-8" />
          </Link>

          <HStack className="hidden lg:flex">
            {links.map(({ label, href }) => (
              <Button
                key={href}
                variant="ghost"
                label={label}
                href={href}
                aria-current={getCurrent(pathname, href)}
                data-nav-item
                className="nav-link nav-item h-11.5 px-4"
              />
            ))}
          </HStack>

          <Button
            variant="ghost"
            label="Tìm nhanh"
            icon={<Icon icon="search" />}
            aria-haspopup="dialog"
            onClick={openSearch}
            data-nav-item
            className="nav-item hidden h-11.5 px-4 lg:flex"
          />

          <HStack vAlign="center" className="hidden lg:flex">
            {session.user === null ? (
              <Button
                variant="ghost"
                label="Đăng nhập"
                aria-haspopup="dialog"
                onClick={openLogin}
                data-nav-item
                className="nav-item h-11.5 px-4"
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
            <GlassMenu
              label="Menu"
              className="nav-menu"
              renderTrigger={(props) => (
                <IconButton
                  variant="ghost"
                  size="lg"
                  label="Menu"
                  icon={<Icon icon="menu" />}
                  className="size-11.5"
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
                  onClick={menuUpload.openInvite}
                />
              ) : (
                <MenuLink label={uploadLabel} href={menuUpload.href} />
              )}
              <DropdownMenuDivider />
              {session.user === null ? (
                <MenuAction label="Đăng nhập" onClick={openLogin} />
              ) : (
                <AccountItems session={session} />
              )}
            </GlassMenu>
          </HStack>
        </HStack>
      </Glass>

      <QuickSearch isOpen={isSearchOpen} onOpenChange={setIsSearchOpen} />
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
