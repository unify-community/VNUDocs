import { useCallback, useState } from "react";
import { useLoaded, type Loaded } from "@/components/use-loaded";
import {
  changeFeedback,
  closeReport,
  createCourse,
  deleteAnnouncement,
  deleteFeedback,
  deleteUserAvatar,
  getAdminAnnouncements,
  getAllUsers,
  getFeedbackPage,
  getOpenedCaseId,
  getOverview,
  getPendingPage,
  getReportPage,
  getSecurityReport,
  getStats,
  getRequestedCourses,
  getTakedownPage,
  openUrgentCase,
  reviewDocument,
  saveAnnouncement,
  sendSanction,
  sendTakedownAction,
  toOpenedCaseNote,
  updateCourse,
  uploadAnnouncementMedia,
} from "@/lib/admin-api";
import { toLockChange } from "@/lib/admin-forms";
import { toAnnouncementInput } from "@/lib/notices";
import type { FeedbackFilter } from "@/lib/feedback";
import type { SecurityPeriod } from "@/lib/security";
import { applyCourseChanges } from "@/lib/session/admin-changes";
import { getReceivedDeadline, toTakedownRecord } from "@/lib/takedown";
import type { Course } from "@/lib/types";
import { useAdminData } from "./admin-context";
import type {
  AdminAccounts,
  AdminAnnouncementList,
  AdminCase,
  AdminCases,
  AdminCourseList,
  AdminInbox,
  AdminReport,
  AdminReports,
  AdminSummary,
  CourseSource,
  PendingDocuments,
  RequestedCourses,
} from "./admin-types";
import { useLinkedList } from "./use-linked-list";

async function loadSummary(signal: AbortSignal): Promise<AdminSummary> {
  const { queue, ...counts } = await getOverview(signal);
  return {
    documentCount: counts.pendingDocuments,
    reportCount: counts.openReports,
    caseCount: counts.openTakedowns,
    feedbackCount: counts.newFeedback,
    documents: queue.documents,
    reports: queue.reports,
    cases: queue.cases.map((item) => ({
      ...item,
      dueAt: getReceivedDeadline(item),
      counterRejection: null,
    })),
  };
}
export const useSummary = (): Loaded<AdminSummary> => useLoaded(loadSummary);

export const useStats = () => useLoaded(getStats);

export const useSecurity = (days: SecurityPeriod) =>
  useLoaded(
    useCallback(
      (signal: AbortSignal) => getSecurityReport(days, signal),
      [days],
    ),
  );

export function useInbox(
  id: string | null,
  { status, kind }: FeedbackFilter,
): AdminInbox {
  const { reloadSummary } = useAdminData();
  const getPage = useCallback(
    (query: string, signal?: AbortSignal) => {
      const params = new URLSearchParams(query);
      // Mở thẳng một thư theo mã thì không lọc.
      if (!params.has("id")) {
        if (status !== null) params.set("status", status);
        if (kind !== null) params.set("kind", kind);
      }
      return getFeedbackPage(params.toString(), signal);
    },
    [status, kind],
  );
  const list = useLinkedList(getPage, id);
  return {
    list,
    change: async (feedbackId, change) => {
      await changeFeedback(feedbackId, change);
      await list.refresh(feedbackId);
      reloadSummary();
    },
    remove: async (feedbackId) => {
      await deleteFeedback(feedbackId);
      list.remove(feedbackId);
      reloadSummary();
    },
  };
}

export function usePendingDocuments(id: string | null): PendingDocuments {
  const { reloadSummary } = useAdminData();
  const list = useLinkedList(getPendingPage, id);
  const finish = (documentId: string) => {
    list.remove(documentId);
    reloadSummary();
  };
  return {
    list,
    approve: async (documentId, checks) => {
      await reviewDocument(documentId, { status: "published", checks });
      finish(documentId);
    },
    reject: async (documentId, reason) => {
      await reviewDocument(documentId, { status: "rejected", reason });
      finish(documentId);
    },
  };
}

const getCasePage = async (
  query: string,
  signal?: AbortSignal,
): Promise<AdminCase[]> =>
  (await getTakedownPage(query, signal)).map((row) => ({
    ...toTakedownRecord(row),
    id: row.id,
    title: row.documentTitle,
    documentStatus: row.documentStatus,
    uploader: row.uploader,
    isOfficial: row.isOfficial,
    details: row,
    isFromReport: false,
    notifiedAt: row.notifiedAt,
  }));

export function useAdminCases(id: string | null): AdminCases {
  const { reloadSummary } = useAdminData();
  const list = useLinkedList(getCasePage, id);
  return {
    list,
    act: async (item, action, { reason, isNotified = false }) => {
      await sendTakedownAction(item.id, {
        action,
        resolutionNote: reason?.trim(),
        ...(isNotified && { notified: true }),
      });
      await list.refresh(item.id);
      reloadSummary();
    },
  };
}

const getAdminReportPage = async (
  query: string,
  signal?: AbortSignal,
): Promise<AdminReport[]> =>
  (await getReportPage(query, signal)).map((row) => ({
    ...row,
    openedCaseId: getOpenedCaseId(row.resolutionNote),
  }));

export function useAdminReports(id: string | null): AdminReports {
  const { reloadSummary } = useAdminData();
  const list = useLinkedList(getAdminReportPage, id);
  /** Hồ sơ đã mở mà báo cáo chưa đóng được, để thử lại không mở thêm hồ sơ. */
  const [openedCases, setOpenedCases] = useState<Record<string, string>>({});
  const finish = async (reportId: string) => {
    await list.refresh(reportId);
    reloadSummary();
  };
  return {
    list,
    canReopen: false,
    setStatus: async (reportId, status) => {
      if (status === "open") return;
      await closeReport(reportId, status);
      await finish(reportId);
    },
    escalate: async (report) => {
      const caseId = openedCases[report.id] ?? (await openUrgentCase(report));
      setOpenedCases((current) => ({ ...current, [report.id]: caseId }));
      await closeReport(report.id, "resolved", toOpenedCaseNote(caseId));
      await finish(report.id);
      return caseId;
    },
  };
}

export function useAccounts(): AdminAccounts {
  const users = useLoaded(getAllUsers);
  return {
    users,
    moderate: async (user, { removesAvatar, level, ...draft }) => {
      // Gỡ ảnh lặp lại được, nên làm trước: thử lại không ghi hai lần xử lý.
      if (removesAvatar) await deleteUserAvatar(user.id);
      if (level !== null) {
        const now = new Date().toISOString();
        const change = { removesAvatar, level, ...draft };
        await sendSanction(user.id, toLockChange(change, now));
      }
      if (users.status === "ready") users.reload();
    },
  };
}

export function useCourseList(source: CourseSource): AdminCourseList {
  const [changes, setChanges] = useState<Record<string, Course>>({});
  if (source === null) throw new Error("Thiếu danh sách môn học");
  return {
    courses: applyCourseChanges(source.courses, changes),
    counts: source.counts,
    canChangeSchool: false,
    save: async (course, isNew) => {
      await (isNew ? createCourse(course) : updateCourse(course));
      setChanges((current) => ({ ...current, [course.slug]: course }));
    },
  };
}

export function useAdminAnnouncements(): AdminAnnouncementList {
  const list = useLoaded(getAdminAnnouncements);
  const reload = () => {
    if (list.status === "ready") list.reload();
  };
  return {
    list,
    save: async (item, draft, onProgress) => {
      const input = toAnnouncementInput(draft, item, new Date().toISOString());
      const total = draft.media.reduce(
        (sum, { file }) => sum + (file?.size ?? 0),
        0,
      );
      let sent = 0;
      const media: Parameters<typeof saveAnnouncement>[1]["media"] = [];
      for (const { id, file, alt } of draft.media) {
        if (file === null) media.push({ id, alt: alt.trim() });
        else {
          const ticket = await uploadAnnouncementMedia(file, (fraction) =>
            onProgress((sent + fraction * file.size) / total),
          );
          sent += file.size;
          media.push({ ticket, alt: alt.trim() });
        }
      }
      await saveAnnouncement(item?.id ?? null, { ...input, media });
      reload();
    },
    remove: async (id) => {
      await deleteAnnouncement(id);
      reload();
    },
  };
}

export function useRequestedCourses(
  counts: Readonly<Record<string, number>> | null,
): RequestedCourses {
  return useLoaded(
    useCallback(
      async (signal: AbortSignal) =>
        // Môn đã có tài liệu thì không còn thiếu.
        (await getRequestedCourses(signal)).filter(
          ({ slug }) => !counts?.[slug],
        ),
      [counts],
    ),
  );
}
