"use client";

import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import type { MockRole } from "@/lib/data/mock/session-users";
import { resetMockStores } from "./browser-store";
import { MOCK_ROLE_KEY, mockRoleStore, parseMockRole } from "./mock-role-store";

const roleOptions: { value: MockRole; label: string }[] = [
  { value: "guest", label: "Khách" },
  { value: "student", label: "Sinh viên" },
  { value: "locked", label: "Bị khóa" },
  { value: "admin", label: "Quản trị viên" },
];

/** Ô chọn vai để xem thử giao diện, chỉ hiện khi phát triển. */
export function DevRoleSwitcher({ role }: { role: MockRole }) {
  return (
    <div className="dev-tools">
      <Selector
        label="Vai xem thử"
        size="sm"
        placement="above"
        options={roleOptions}
        value={role}
        onChange={(value) => mockRoleStore.set(parseMockRole(value))}
        width="100%"
      />
      <Button
        size="sm"
        label="Khôi phục dữ liệu mẫu"
        onClick={() => resetMockStores([MOCK_ROLE_KEY])}
        className="w-full"
      />
    </div>
  );
}
