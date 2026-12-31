"use client";

import type { ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
  type DropdownMenuTriggerProps,
} from "@astryxdesign/core/DropdownMenu";
import type { IconType } from "@astryxdesign/core/Icon";
import {
  FolderIcon,
  LogoutIcon,
  SettingsIcon,
  ShieldIcon,
} from "@/themes/vnudocs/icons";
import { UserAvatar } from "@/components/user-avatar";
import { attachLens } from "@/components/glass/attach-lens";
import { getAdminHref } from "@/lib/account-access";
import { schoolLabels } from "@/lib/labels";
import type { Session } from "@/lib/session/session-provider";
import type { User } from "@/lib/types";

/** Menu của Astryx không nhận ref, nên lấy phần tử menu từ một điểm neo bên trong. */
const attachMenuLens = (anchor: HTMLElement | null) =>
  attachLens(anchor?.closest<HTMLElement>(".glass") ?? null);

interface GlassMenuProps {
  label: string;
  className?: string;
  renderTrigger: (props: DropdownMenuTriggerProps) => ReactNode;
  children: ReactNode;
}

/** Popover nằm ở top layer, nên kính của menu không bị lồng trong kính navbar. */
export function GlassMenu({
  label,
  className = "",
  renderTrigger,
  children,
}: GlassMenuProps) {
  return (
    <DropdownMenu
      renderTrigger={renderTrigger}
      aria-label={label}
      alignment="end"
      menuWidth={224}
      menuMaxHeight={480}
      className={`glass glass-dense ${className}`}
    >
      <span ref={attachMenuLens} hidden />
      {children}
    </DropdownMenu>
  );
}

const itemClassName = "min-h-11";

export function MenuLink({
  label,
  href,
  icon,
  current,
  className = "",
}: {
  label: string;
  icon?: IconType;
  href: string;
  current?: "page" | "true";
  className?: string;
}) {
  return (
    <DropdownMenuItem
      label={label}
      icon={icon}
      href={href}
      aria-current={current}
      className={`nav-link ${itemClassName} ${className}`}
    />
  );
}

export function MenuAction({
  label,
  icon,
  onClick,
  className = "",
}: {
  label: string;
  icon?: IconType;
  onClick: () => void;
  className?: string;
}) {
  return (
    <DropdownMenuItem
      label={label}
      icon={icon}
      onClick={onClick}
      className={`${itemClassName} ${className}`}
    />
  );
}

export function AccountItems({ session }: { session: Session }) {
  const adminHref = getAdminHref(session);
  return (
    <>
      <MenuLink label="Tủ tài liệu" href="/library" icon={FolderIcon} />
      <MenuLink label="Cài đặt" href="/settings" icon={SettingsIcon} />
      {adminHref !== undefined && (
        <MenuLink label="Quản trị" href={adminHref} icon={ShieldIcon} />
      )}
      <DropdownMenuDivider />
      <MenuAction
        label="Đăng xuất"
        icon={LogoutIcon}
        onClick={session.signOut}
      />
    </>
  );
}

export function AccountMenu({
  session,
  user,
}: {
  session: Session;
  user: User;
}) {
  // Chưa thiết lập hồ sơ thì chưa có nickname và trường.
  const label = user.nickname
    ? `Tài khoản ${user.nickname}, ${schoolLabels[user.school]}`
    : "Tài khoản";
  return (
    <GlassMenu
      label={label}
      className="account-menu"
      renderTrigger={(props) => (
        <button
          type="button"
          aria-label={label}
          {...props}
          className="account-button flex size-11 cursor-pointer items-center justify-center rounded-full outline-offset-2 focus-visible:outline-2 focus-visible:outline-(--focus-outline-color)"
        >
          <UserAvatar
            userId={user.id}
            nickname={user.nickname}
            avatarUrl={user.avatarUrl}
            school={user.nickname ? user.school : null}
            size={32}
            isDecorative
          />
        </button>
      )}
    >
      <AccountItems session={session} />
    </GlassMenu>
  );
}
