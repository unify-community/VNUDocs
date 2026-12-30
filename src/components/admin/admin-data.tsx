"use client";

import { useState, type ReactNode } from "react";
import type { Loaded } from "@/components/use-loaded";
import type { AdminStats } from "@/lib/admin-stats";
import type { FeedbackFilter } from "@/lib/feedback";
import type { SecurityPeriod, SecurityReport } from "@/lib/security";
import { isMockMode } from "@/lib/session/mock-mode";
import { mockNow } from "@/lib/session/takedown-store";
import { AdminContext } from "./admin-context";
import type {
  AdminAccounts,
  AdminAnnouncementList,
  AdminCases,
  AdminCourseList,
  AdminInbox,
  AdminReports,
  CourseSource,
  PendingDocuments,
  RequestedCourses,
} from "./admin-types";
import * as mock from "./mock-admin";
import * as real from "./real-admin";

interface ProviderProps {
  /** Dữ liệu mẫu, null khi đọc từ API. */
  source: mock.AdminSource | null;
  children: ReactNode;
}

function MockProvider({ source, children }: ProviderProps) {
  if (source === null) throw new Error("Thiếu dữ liệu mẫu");
  const data = mock.useMockAdmin(source);
  const feedbackCount = mock.useNewFeedbackCount();
  const [origin] = useState(() => window.location.origin);
  return (
    <AdminContext
      value={{
        isSample: true,
        now: mockNow,
        origin,
        summary: mock.toMockSummary(data, feedbackCount),
        reloadSummary: () => undefined,
        mock: data,
      }}
    >
      {children}
    </AdminContext>
  );
}

function RealProvider({ children }: ProviderProps) {
  const summary = real.useSummary();
  const [now] = useState(() => new Date().toISOString());
  const [origin] = useState(() => window.location.origin);
  return (
    <AdminContext
      value={{
        isSample: false,
        now,
        origin,
        summary,
        reloadSummary: () => {
          if (summary.status === "ready") summary.reload();
          else if (summary.status === "failed") summary.retry();
        },
        mock: null,
      }}
    >
      {children}
    </AdminContext>
  );
}

/** Chỉ dựng khi đã biết người xem là quản trị viên, nên luôn ở trình duyệt. */
export const AdminDataProvider = isMockMode ? MockProvider : RealProvider;

export const useStats: () => Loaded<AdminStats> = isMockMode
  ? mock.useStats
  : real.useStats;
export const useSecurity: (days: SecurityPeriod) => Loaded<SecurityReport> =
  isMockMode ? mock.useSecurity : real.useSecurity;
export const useInbox: (
  id: string | null,
  filter: FeedbackFilter,
) => AdminInbox = isMockMode ? mock.useInbox : real.useInbox;
export const usePendingDocuments: (id: string | null) => PendingDocuments =
  isMockMode ? mock.usePendingDocuments : real.usePendingDocuments;
export const useAdminCases: (id: string | null) => AdminCases = isMockMode
  ? mock.useAdminCases
  : real.useAdminCases;
export const useAdminReports: (id: string | null) => AdminReports = isMockMode
  ? mock.useAdminReports
  : real.useAdminReports;
export const useAccounts: () => AdminAccounts = isMockMode
  ? mock.useAccounts
  : real.useAccounts;
export const useCourseList: (source: CourseSource) => AdminCourseList =
  isMockMode ? mock.useCourseList : real.useCourseList;
export const useAdminAnnouncements: () => AdminAnnouncementList = isMockMode
  ? mock.useAdminAnnouncements
  : real.useAdminAnnouncements;
export const useRequestedCourses: (
  counts: Readonly<Record<string, number>> | null,
) => RequestedCourses = isMockMode
  ? mock.useRequestedCourses
  : real.useRequestedCourses;
