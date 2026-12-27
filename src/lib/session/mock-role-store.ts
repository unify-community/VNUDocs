import type { MockRole } from "@/lib/data/mock/session-users";
import { createBrowserStore } from "./browser-store";

const mockRoles: readonly MockRole[] = ["guest", "student", "locked", "admin"];

export function parseMockRole(value: string | null): MockRole {
  return mockRoles.find((role) => role === value) ?? "guest";
}

/** Server và lần render đầu ở client đều là khách, nên không lệch hydration. */
export const mockRoleStore = createBrowserStore<MockRole>({
  key: "vnudocs:mock-role",
  initial: "guest",
  parse: parseMockRole,
  serialize: (role) => role,
});
