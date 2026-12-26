// DỮ LIỆU MẪU: không phải người dùng, tài liệu hay hồ sơ thật.
import type { User } from "../../types";
import { mockUsers } from "./users";

export type MockRole = "guest" | "student" | "locked" | "admin";

const userIdByRole: Record<MockRole, string | null> = {
  guest: null,
  student: "user-01",
  locked: "user-09",
  admin: "user-12",
};

export function getMockSessionUser(role: MockRole): User | null {
  return mockUsers.find((user) => user.id === userIdByRole[role]) ?? null;
}
