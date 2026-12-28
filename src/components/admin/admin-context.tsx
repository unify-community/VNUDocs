"use client";

import { createContext, use } from "react";
import type { Loaded } from "@/components/use-loaded";
import type { IsoDateTime } from "@/lib/types";
import type { AdminSummary } from "./admin-types";
import type { MockAdmin } from "./mock-admin";

interface AdminContextValue {
  isSample: boolean;
  now: IsoDateTime;
  /** Địa chỉ của trang đang mở, để ghi vào thư báo. */
  origin: string;
  summary: Loaded<AdminSummary>;
  reloadSummary: () => void;
  /** null khi dùng dữ liệu thật. */
  mock: MockAdmin | null;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

/** Phần dùng chung của mọi trang quản trị. */
export function useAdminData(): AdminContextValue {
  const value = use(AdminContext);
  if (value === null) throw new Error("Thiếu AdminDataProvider");
  return value;
}
