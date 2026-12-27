"use client";

import { Selector } from "@astryxdesign/core/Selector";
import type { MockRole } from "@/lib/data/mock/session-users";
import { mockRoleStore, parseMockRole } from "./mock-role-store";

const roleOptions: { value: MockRole; label: string }[] = [
  { value: "guest", label: "Khách" },
  { value: "student", label: "Sinh viên" },
  { value: "locked", label: "Bị khóa" },
  { value: "admin", label: "Quản trị viên" },
];

/** Ô chọn vai để xem thử giao diện, chỉ hiện khi phát triển. */
export function DevRoleSwitcher({ role }: { role: MockRole }) {
  return (
    <Selector
      label="Vai xem thử"
      size="sm"
      placement="above"
      options={roleOptions}
      value={role}
      onChange={(value) => mockRoleStore.set(parseMockRole(value))}
      containerClassName="fixed right-4 bottom-4 z-50 w-40"
    />
  );
}
