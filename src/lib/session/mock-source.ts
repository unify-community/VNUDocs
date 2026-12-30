import type { VisitDay } from "@/lib/admin-stats";
import type { Library } from "@/lib/data";
import type { AdminFeedback } from "@/lib/feedback";
import type { AccountNotice, AdminAnnouncement } from "@/lib/notices";
import type { SecurityPeriod, SecurityReport } from "@/lib/security";
import type {
  ConsentLog,
  Course,
  Document,
  DocumentRequest,
  Report,
  TakedownRequest,
  User,
  Vote,
} from "@/lib/types";

// Dữ liệu mẫu của phiên giả lập, chỉ có ở chế độ mẫu. Import thường luôn bị đóng
// gói; import trong nhánh điều kiện thì được bỏ hẳn khỏi tệp gửi ra ngoài lúc
// build bản production, nên dữ liệu mẫu không lộ ra.

const runtime =
  process.env.NODE_ENV === "test" ||
  (process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true")
    ? await import("@/lib/data/mock/runtime")
    : null;

export const MOCK_NOW = runtime?.MOCK_NOW ?? "";
export const MOCK_PREFIX = runtime?.MOCK_PREFIX ?? null;

export let takedownSeeds: readonly TakedownRequest[] = [];
export let reportSeeds: readonly Report[] = [];
export let bookmarkSeeds: readonly Pick<Vote, "userId" | "documentId">[] = [];
export let requestSeeds: readonly DocumentRequest[] = [];
export let voteSeeds: readonly Vote[] = [];
export let documentSeeds: readonly Document[] = [];
export let userSeeds: readonly User[] = [];
export let courseSeeds: readonly Course[] = [];
export let announcementSeeds: readonly AdminAnnouncement[] = [];
export let visitSeeds: readonly VisitDay[] = [];
export let feedbackSeeds: readonly AdminFeedback[] = [];
export let getSecuritySeed: ((days: SecurityPeriod) => SecurityReport) | null =
  null;
export let accountNoticeSeeds: (userId: string) => AccountNotice[] = () => [];

if (
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
) {
  const [
    takedowns,
    activity,
    votes,
    documents,
    users,
    courses,
    notices,
    security,
  ] = await Promise.all([
    import("@/lib/data/mock/takedowns"),
    import("@/lib/data/mock/activity"),
    import("@/lib/data/mock/votes"),
    import("@/lib/data/mock/documents"),
    import("@/lib/data/mock/users"),
    import("@/lib/data/courses"),
    import("@/lib/data/mock/notices"),
    import("@/lib/data/mock/security"),
  ]);
  visitSeeds = security.mockVisits;
  feedbackSeeds = security.mockFeedback;
  getSecuritySeed = security.getMockSecurity;
  takedownSeeds = takedowns.mockTakedownRequests;
  reportSeeds = activity.mockReports;
  bookmarkSeeds = activity.mockBookmarks;
  requestSeeds = activity.mockDocumentRequests;
  voteSeeds = votes.mockVotes;
  documentSeeds = documents.mockDocuments;
  userSeeds = users.mockUsers;
  courseSeeds = courses.courses;
  announcementSeeds = notices.mockAnnouncements;
  accountNoticeSeeds = notices.getMockAccountNotices;
}

export async function loadMockLibrary(userId: string): Promise<Library> {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
  ) {
    const { getLibrary } = await import("@/lib/data/sample");
    return getLibrary(userId);
  }
  return { bookmarks: [], contributions: [], currentTermPoints: 0 };
}

export async function loadMockConsentLogs(
  userId: string,
): Promise<ConsentLog[]> {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
  ) {
    const { getConsentLogs } = await import("@/lib/data/sample");
    return getConsentLogs(userId);
  }
  return [];
}
