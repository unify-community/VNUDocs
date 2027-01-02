import type { Loaded } from "@/components/use-loaded";
import { isUrgentReason, toLockChange } from "@/lib/admin-forms";
import { buildWeeks, type AdminStats } from "@/lib/admin-stats";
import { compareCases, isOpenCase } from "@/lib/admin-queue";
import type { DocumentView, MissingCourse } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";
import { toAnnouncementInput, type DraftMedia } from "@/lib/notices";
import {
  deleteMockAnnouncement,
  saveMockAnnouncement,
  useMockAdminAnnouncements,
} from "@/lib/session/notice-store";
import { shrinkImage, toDataUrl } from "@/lib/shrink-image";
import {
  applyLock,
  setAccountLock,
  useLockChanges,
} from "@/lib/session/account-locks";
import { saveAvatar, useAvatarChanges } from "@/lib/session/account-setup";
import {
  applyCourseChanges,
  applyReportStatus,
  saveCourse,
  setReportStatus,
  useCourseChanges,
  useReportStatuses,
} from "@/lib/session/admin-changes";
import {
  approveDocument,
  rejectDocument,
  useDocumentChanges,
} from "@/lib/session/document-changes";
import {
  useDeletedDocuments,
  useSubmittedDocuments,
} from "@/lib/session/own-documents";
import {
  getSourceReportId,
  mergeCases,
  mockNow,
  openUrgentCase,
  performAction,
  useTakedownRecords,
} from "@/lib/session/takedown-store";
import {
  changeMockFeedback,
  deleteMockFeedback,
  useMockFeedback,
} from "@/lib/session/feedback-store";
import { calculateTermPoints, getRankingTerm } from "@/lib/scoring";
import {
  getSecuritySeed,
  visitSeeds,
  voteSeeds,
} from "@/lib/session/mock-source";
import { useSession } from "@/lib/session/session-provider";
import type { FeedbackFilter } from "@/lib/feedback";
import type { SecurityPeriod, SecurityReport } from "@/lib/security";
import type { Course, Report, TakedownRequest, User } from "@/lib/types";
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
  PendingDocuments,
  RequestedCourses,
} from "./admin-types";
import type { AdminList } from "./use-linked-list";

/** Dữ liệu mẫu đọc ở server, chưa có phần đã đổi trong trình duyệt này. */
export interface AdminSource {
  documents: DocumentView[];
  reports: Report[];
  takedowns: TakedownRequest[];
  users: User[];
  courses: Course[];
  missingCourses: MissingCourse[];
}

const byTime = (a: string, b: string) => Date.parse(a) - Date.parse(b);

/** Dữ liệu mẫu sau mọi việc đã làm trong trình duyệt này. */
export function useMockAdmin(source: AdminSource) {
  const applyDocument = useDocumentChanges();
  const deleted = useDeletedDocuments();
  const submitted = useSubmittedDocuments(source.users);
  const records = useTakedownRecords();
  const statuses = useReportStatuses();
  const locks = useLockChanges();
  const avatars = useAvatarChanges();
  const courseChanges = useCourseChanges();

  const courses = applyCourseChanges(source.courses, courseChanges);
  const coursesBySlug = new Map(courses.map((course) => [course.slug, course]));
  const submittedIds = new Set(submitted.map(({ id }) => id));
  const documents = [
    ...source.documents.filter(({ id }) => !submittedIds.has(id)),
    ...submitted,
  ]
    .filter(({ id }) => deleted[id] === undefined)
    .map((document) => ({
      ...applyDocument(document),
      course: coursesBySlug.get(document.courseSlug) ?? document.course,
    }));
  const documentsById = new Map(documents.map((item) => [item.id, item]));
  const users = source.users.map((user) => {
    const avatar = avatars[user.id];
    return {
      ...applyLock(user, locks),
      avatarUrl: avatar === undefined ? user.avatarUrl : avatar || null,
    };
  });
  const getUser = (id: string | null | undefined) =>
    users.find((user) => user.id === id) ?? null;
  /** Người đăng đã tự xóa thì hồ sơ vẫn còn, nhưng không còn tên. */
  const getDocumentFacts = (id: string) => {
    const document = documentsById.get(id);
    return {
      title:
        document === undefined
          ? "Tài liệu đã bị xóa"
          : stripSamplePrefix(document.title),
      documentStatus: document?.status ?? null,
    };
  };

  const cases = mergeCases(source.takedowns, records)
    .map((item): AdminCase => {
      const isFromReport = getSourceReportId(item.id) !== null;
      const uploader = getUser(documentsById.get(item.documentId)?.uploaderId);
      return {
        ...item,
        ...getDocumentFacts(item.documentId),
        uploader: uploader === null ? null : { ...uploader, email: null },
        isOfficial: false,
        isFromReport,
        details:
          item.details ??
          (isFromReport
            ? "Hồ sơ này mở từ một báo cáo vi phạm, nên không có thông tin bên yêu cầu."
            : "Bản xem thử không lưu nội dung, thông tin cá nhân và chứng cứ của hồ sơ mới gửi."),
        notifiedAt: item.notifiedAt ?? null,
      };
    })
    .toSorted((a, b) => compareCases(a, b, mockNow));
  const openReportsFirst = (a: Report, b: Report) =>
    Number(b.status === "open") - Number(a.status === "open") ||
    (a.status === "open" ? byTime(a.createdAt, b.createdAt) : 0);
  const reports = source.reports
    .map((report) => applyReportStatus(report, statuses))
    .toSorted(openReportsFirst)
    .map((report): AdminReport => ({
      ...report,
      ...getDocumentFacts(report.documentId),
      reporterNickname: getUser(report.reporterId)?.nickname ?? null,
      openedCaseId:
        cases.find(({ id }) => getSourceReportId(id) === report.id)?.id ?? null,
    }));

  return {
    documents,
    /** Gửi trước đứng trước. */
    pendingDocuments: documents
      .filter(({ status }) => status === "pending")
      .toSorted((a, b) => byTime(a.uploadedAt, b.uploadedAt)),
    cases,
    reports,
    users,
    courses,
    missingCourses: source.missingCourses.map((item) => ({
      ...item,
      course: coursesBySlug.get(item.course.slug) ?? item.course,
    })),
  };
}
export type MockAdmin = ReturnType<typeof useMockAdmin>;

export function toMockSummary(
  { pendingDocuments, cases, reports }: MockAdmin,
  feedbackCount: number,
): Loaded<AdminSummary> {
  const openCases = cases.filter(isOpenCase);
  const openReports = reports.filter(({ status }) => status === "open");
  return toReady({
    documentCount: pendingDocuments.length,
    reportCount: openReports.length,
    caseCount: openCases.length,
    feedbackCount,
    documents: pendingDocuments,
    reports: openReports,
    cases: openCases,
  });
}

/** Bản mẫu không ghi lượt tải; ngày vào lấy theo bài đầu tiên đã gửi. */
function toMockStats({ documents, users, courses }: MockAdmin): AdminStats {
  const published = documents.filter(({ status }) => status === "published");
  const schoolOf = new Map(courses.map(({ slug, school }) => [slug, school]));
  const countBy = <T extends string>(items: readonly T[]) => {
    const counts = new Map<T, number>();
    for (const item of items) counts.set(item, (counts.get(item) ?? 0) + 1);
    return [...counts].toSorted((a, b) => b[1] - a[1]);
  };
  const firstUploads = users.flatMap(({ id }) => {
    const [first] = documents
      .filter(({ uploaderId }) => uploaderId === id)
      .map(({ uploadedAt }) => uploadedAt)
      .toSorted(byTime);
    return first === undefined ? [] : [first];
  });
  return {
    documents: published.length,
    downloads: 0,
    members: users.length,
    courses: new Set(published.map(({ courseSlug }) => courseSlug)).size,
    storageBytes: documents.reduce((sum, item) => sum + item.sizeBytes, 0),
    storageLimit: 9_000_000_000,
    weeks: buildWeeks(
      {
        published: published.map((item) => item.approvedAt ?? item.uploadedAt),
        submitted: documents.map((item) => item.uploadedAt),
        members: firstUploads,
      },
      mockNow,
    ),
    visits: [...visitSeeds],
    visitsSince: visitSeeds[0]?.day ?? null,
    statuses: countBy(documents.map((item) => item.status)).map(
      ([status, count]) => ({ status, count }),
    ),
    types: countBy(published.map((item) => item.type)).map(([type, count]) => ({
      type,
      count,
    })),
    schools: countBy(
      published.map((item) => schoolOf.get(item.courseSlug) ?? "OTHER"),
    ).map(([school, count]) => ({ school, count })),
    top: [],
  };
}
export const useStats = (): Loaded<AdminStats> =>
  toReady(toMockStats(useMock()));

const doNothing = () => undefined;
const toReady = <T>(value: T): Loaded<T> => ({
  status: "ready",
  value,
  reload: doNothing,
});
const toList = <T>(items: readonly T[]): AdminList<T> => ({
  items,
  isLoading: false,
  error: null,
  hasMore: false,
  isLoadingMore: false,
  loadMore: async () => undefined,
  reload: doNothing,
  remove: doNothing,
  refresh: async () => undefined,
});

function useMock(): MockAdmin {
  const { mock } = useAdminData();
  if (mock === null) throw new Error("Thiếu dữ liệu mẫu");
  return mock;
}

export function useSecurity(days: SecurityPeriod): Loaded<SecurityReport> {
  if (getSecuritySeed === null) throw new Error("Thiếu dữ liệu mẫu");
  return toReady(getSecuritySeed(days));
}

export const useNewFeedbackCount = () =>
  useMockFeedback(null).filter(({ status }) => status === "new").length;

export function useInbox(
  id: string | null,
  { status, kind }: FeedbackFilter,
): AdminInbox {
  const nickname = useSession().user?.nickname ?? null;
  const items = useMockFeedback(nickname).filter(
    (item) =>
      item.id === id ||
      ((status === null || item.status === status) &&
        (kind === null || item.kind === kind)),
  );
  return {
    list: toList(items),
    change: async (feedbackId, change) =>
      changeMockFeedback(feedbackId, change),
    remove: async (feedbackId) => deleteMockFeedback(feedbackId),
  };
}

export const usePendingDocuments = (): PendingDocuments => ({
  list: toList(useMock().pendingDocuments),
  approve: async (id) => approveDocument(id),
  reject: async (id, reason) => rejectDocument(id, reason),
});

export const useAdminCases = (): AdminCases => ({
  list: toList(useMock().cases),
  act: async (item, action, { reason, isNotified }) =>
    performAction(item, action, reason, isNotified),
});

export const useAdminReports = (): AdminReports => ({
  list: toList(useMock().reports),
  canReopen: true,
  setStatus: async (id, status) => setReportStatus(id, status),
  escalate: async (report) => {
    if (!isUrgentReason(report.reason))
      throw new Error("Báo cáo không khẩn cấp");
    const caseId = openUrgentCase(report);
    setReportStatus(report.id, "resolved");
    return caseId;
  },
});

export function useAccounts(): AdminAccounts {
  const { users, documents } = useMock();
  const points = calculateTermPoints(
    documents,
    voteSeeds,
    users,
    getRankingTerm(mockNow),
  );
  return {
    users: toReady(
      users.map((user) => ({
        ...user,
        currentTermPoints: points.get(user.id) ?? 0,
      })),
    ),
    moderate: async (user, { level, ...draft }) => {
      if (level !== null) {
        setAccountLock(user.id, toLockChange({ ...draft, level }, mockNow));
      }
      if (draft.removesAvatar) saveAvatar(user.id, null);
    },
  };
}

export function useCourseList(): AdminCourseList {
  const { courses, documents } = useMock();
  const counts: Record<string, number> = {};
  for (const { status, courseSlug } of documents) {
    if (status !== "published") continue;
    counts[courseSlug] = (counts[courseSlug] ?? 0) + 1;
  }
  return {
    courses,
    counts,
    canChangeSchool: true,
    save: async (course) => saveCourse(course),
  };
}

/**
 * Ảnh mẫu nằm trong trình duyệt nên thu nhỏ thêm, không gửi đi đâu. Video quá
 * nặng để lưu lại, nên chỉ xem được tới khi tải lại trang.
 */
const MOCK_IMAGE_WIDTH = 960;
const toMockUrl = async ({ kind, file, url }: DraftMedia) => {
  if (file === null) return url;
  return kind === "video"
    ? URL.createObjectURL(file)
    : toDataUrl(await shrinkImage(file, MOCK_IMAGE_WIDTH));
};
export const useAdminAnnouncements = (): AdminAnnouncementList => ({
  list: toReady(useMockAdminAnnouncements()),
  save: async (item, draft) => {
    const { link, publishedAt, ...input } = toAnnouncementInput(
      draft,
      item,
      mockNow,
    );
    saveMockAnnouncement({
      ...input,
      id: item?.id ?? crypto.randomUUID(),
      linkLabel: link?.label ?? null,
      linkUrl: link?.url ?? null,
      publishedAt: publishedAt === "now" ? mockNow : publishedAt,
      media: await Promise.all(
        draft.media.map(async (media) => ({
          id: media.id,
          kind: media.kind,
          alt: media.alt.trim(),
          url: await toMockUrl(media),
        })),
      ),
      updatedAt: mockNow,
    });
  },
  remove: async (id) => deleteMockAnnouncement(id),
});

export const useRequestedCourses = (): RequestedCourses =>
  toReady(
    useMock().missingCourses.map(({ course, ...item }) => ({
      ...item,
      slug: course.slug,
      code: course.code,
      name: course.name,
      school: course.school,
    })),
  );
