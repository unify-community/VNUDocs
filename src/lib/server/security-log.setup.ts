import { vi } from "vitest";

/**
 * Test không có cơ sở dữ liệu thì không ghi nhật ký. Test nào cần xem nhật ký
 * thì gọi `vi.unmock("@/modules/security/security.repository")`.
 */
vi.mock("@/modules/security/security.repository", () => ({
  insertEvent: vi.fn(async () => {}),
  insertAdminAction: vi.fn(async () => {}),
  pruneSecurityLog: vi.fn(async () => {}),
  readSecurityReport: vi.fn(async () => ({
    storage: {},
    lastMaintenance: null,
  })),
}));
