"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { DropdownMenuDivider } from "@astryxdesign/core/DropdownMenu";
import { HStack } from "@astryxdesign/core/HStack";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Kbd } from "@astryxdesign/core/Kbd";
import { Link } from "@astryxdesign/core/Link";
import { Glass } from "@/components/glass/glass";
import { useSession, type SessionStatus } from "@/lib/session/session-provider";
import {
  AccountItems,
  AccountMenu,
  GlassMenu,
  MenuAction,
  MenuLink,
} from "./account-menu";
import { QuickSearch } from "./quick-search";
import { UploadInvite } from "./upload-invite";

const links = [
  { label: "Môn học", href: "/courses" },
  { label: "Bảng xếp hạng", href: "/leaderboard" },
];

/** Khách không có trang đích mà thấy hộp thoại mời đăng nhập. */
const uploadHrefs: Record<SessionStatus, string | undefined> = {
  guest: undefined,
  active: "/upload",
  locked: "/account-locked",
};

const isApplePlatform = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

export function Navbar() {
  const session = useSession();
  const pathname = usePathname();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const uploadHref = uploadHrefs[session.status];
  const openSearch = () => setIsSearchOpen(true);
  const openInvite = () => setIsInviteOpen(true);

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
        className="fixed inset-x-3 top-3 z-40 mx-auto h-14 max-w-6xl rounded-(--radius-container) md:inset-x-8"
      >
        <HStack
          as="nav"
          aria-label="Điều hướng chính"
          height="100%"
          vAlign="center"
          gap={1}
          className="pr-2 pl-4 md:pl-5"
        >
          <Link
            href="/"
            size="lg"
            weight="semibold"
            color="primary"
            className="mr-auto flex h-11 items-center md:mr-3"
          >
            VNUDocs
          </Link>

          <HStack gap={1} className="mr-auto hidden md:flex">
            {links.map(({ label, href }) => (
              <Button
                key={href}
                variant="ghost"
                label={label}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
              />
            ))}
          </HStack>

          <Button
            variant="ghost"
            label="Tìm nhanh"
            icon={<Icon icon="search" />}
            endContent={<Kbd keys="mod+k" />}
            aria-haspopup="dialog"
            onClick={openSearch}
            className="hidden lg:flex"
          />
          <IconButton
            variant="ghost"
            size="lg"
            label="Tìm nhanh"
            icon={<Icon icon="search" />}
            aria-haspopup="dialog"
            onClick={openSearch}
            className="lg:hidden"
          />

          <HStack gap={2} vAlign="center" className="hidden md:flex">
            <Button
              variant="primary"
              label="Tải tài liệu lên"
              {...(uploadHref === undefined
                ? { onClick: openInvite, "aria-haspopup": "dialog" }
                : { href: uploadHref })}
            />
            {session.user === null ? (
              <Button variant="ghost" label="Đăng nhập" href="/login" />
            ) : (
              <AccountMenu session={session} user={session.user} />
            )}
          </HStack>

          <HStack className="md:hidden">
            <GlassMenu
              label="Menu"
              renderTrigger={(props) => (
                <IconButton
                  variant="ghost"
                  size="lg"
                  label="Menu"
                  icon={<Icon icon="menu" />}
                  {...props}
                />
              )}
            >
              {links.map((link) => (
                <MenuLink key={link.href} {...link} />
              ))}
              {uploadHref === undefined ? (
                <MenuAction label="Tải tài liệu lên" onClick={openInvite} />
              ) : (
                <MenuLink label="Tải tài liệu lên" href={uploadHref} />
              )}
              <DropdownMenuDivider />
              {session.user === null ? (
                <MenuLink label="Đăng nhập" href="/login" />
              ) : (
                <AccountItems session={session} />
              )}
            </GlassMenu>
          </HStack>
        </HStack>
      </Glass>

      <QuickSearch isOpen={isSearchOpen} onOpenChange={setIsSearchOpen} />
      <UploadInvite isOpen={isInviteOpen} onOpenChange={setIsInviteOpen} />
    </>
  );
}
