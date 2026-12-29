// Nguồn mẫu, chỉ có ở bản phát triển. Trang gọi qua "@/lib/data".
import { filterCourses, type CourseFilters } from "../course-filters";
import {
  byNewest,
  filterDocuments,
  rankByRelevance,
  sortDocuments,
  toDocumentGroups,
  type DocumentGroup,
} from "../document-filters";
import {
  getLatestPerCourse,
  groupByApprovedMonth,
  COURSES_PER_MONTH,
  RECENT_MONTHS,
} from "../new-documents";
import {
  buildLeaderboard,
  calculateTermPoints,
  getEffectiveVotes,
  getRankingTerm,
  LEADERBOARD_SIZE,
  listRankingTerms,
  toTimestamp,
  type LeaderboardEntry,
  type RankingTerm,
} from "../scoring";
import { schools } from "../labels";
import { findSimilarCourses } from "../search";
import { listStudyTerms } from "../study-terms";
import type {
  ConsentLog,
  Course,
  Document,
  DocumentStatus,
  DocumentType,
  Report,
  School,
  TakedownRequest,
  User,
} from "../types";
import { courses as uetCourses } from "./courses";
import {
  mockBookmarks,
  mockDocumentRequests,
  mockReports,
} from "./mock/activity";
import { mockConsentLogs } from "./mock/consents";
import { mockDocuments } from "./mock/documents";
import { MOCK_NOW } from "./mock/now";
import { mockTakedownRequests } from "./mock/takedowns";
import { mockUsers } from "./mock/users";
import { mockVotes } from "./mock/votes";
import { schoolCourses } from "./school-courses";
import type {
  DocumentFilters,
  DocumentView,
  Library,
  MissingCourse,
  PublicProfile,
  SearchResults,
} from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const REJECTED_FILE_RETENTION_DAYS = 30;

const courses: readonly Course[] = [...uetCourses, ...schoolCourses];
const coursesBySlug = new Map(courses.map((course) => [course.slug, course]));
const usersById = new Map(mockUsers.map((user) => [user.id, user]));
const effectiveVotes = getEffectiveVotes(mockVotes, mockUsers);

function toView(document: Document): DocumentView {
  const course = coursesBySlug.get(document.courseSlug);
  if (course === undefined) {
    throw new Error(`Không tìm thấy môn học: ${document.courseSlug}`);
  }
  const votes = effectiveVotes.filter(
    (vote) =>
      vote.documentId === document.id && vote.userId !== document.uploaderId,
  );
  const uploader =
    document.uploaderId === null
      ? undefined
      : usersById.get(document.uploaderId);
  return {
    ...document,
    course,
    extension: null,
    uploaderNickname: uploader?.nickname ?? null,
    upvotes: votes.filter((vote) => vote.value === 1).length,
    downvotes: votes.filter((vote) => vote.value === -1).length,
  };
}

function getPublishedViews(): DocumentView[] {
  return mockDocuments
    .filter((document) => document.status === "published")
    .toSorted(byNewest)
    .map(toView);
}

function getOpenDisputeId(documentId: string): string | null {
  const request = mockTakedownRequests.find(
    (item) => item.documentId === documentId && item.resolvedAt === null,
  );
  return request?.id ?? null;
}

// Hàm công khai: khách cũng gọi được, chỉ trả tài liệu published.

export async function getSchoolsWithCourses(): Promise<School[]> {
  const available = new Set(courses.map(({ school }) => school));
  return schools.filter((school) => available.has(school));
}

export async function getCourses(
  filters: CourseFilters = {},
): Promise<Course[]> {
  return filterCourses(courses, filters);
}

/** Số tài liệu published theo slug của môn. Môn chưa có tài liệu không có khóa. */
export async function getPublishedDocumentCounts(): Promise<
  Record<string, number>
> {
  const counts: Record<string, number> = {};
  for (const { status, courseSlug } of mockDocuments) {
    if (status !== "published") continue;
    counts[courseSlug] = (counts[courseSlug] ?? 0) + 1;
  }
  return counts;
}

/** Các kỳ học chọn được khi tải tài liệu lên, mới nhất đứng trước. */
export async function getStudyTerms(): Promise<string[]> {
  return listStudyTerms(MOCK_NOW);
}

export async function getCourseBySlug(slug: string): Promise<Course | null> {
  return coursesBySlug.get(slug) ?? null;
}

/** Tài liệu của một môn hoặc khớp từ khóa. Có từ khóa thì khớp nhất đứng trước. */
function findDocuments({
  courseSlug,
  query,
}: Pick<DocumentFilters, "courseSlug" | "query">): DocumentView[] {
  const documents = getPublishedViews().filter(
    (document) =>
      courseSlug === undefined || document.courseSlug === courseSlug,
  );
  if (query === undefined) return documents;
  const slugs = new Set(
    filterCourses(courses, { query }).map((course) => course.slug),
  );
  return query.trim() === "" ? [] : rankByRelevance(documents, query, slugs);
}

export async function getDocuments({
  courseSlug,
  query,
  sort = "newest",
  limit,
  ...filters
}: DocumentFilters = {}): Promise<DocumentView[]> {
  const documents = filterDocuments(
    findDocuments({ courseSlug, query }),
    filters,
  );
  return sortDocuments(documents, sort).slice(0, limit);
}

export async function getDocumentGroups(
  filters: Pick<DocumentFilters, "courseSlug" | "query"> = {},
): Promise<DocumentGroup[]> {
  return toDocumentGroups(findDocuments(filters));
}

export async function getRecentDocuments(
  type?: DocumentType,
): Promise<DocumentView[]> {
  return groupByApprovedMonth(getPublishedViews())
    .slice(0, RECENT_MONTHS)
    .flatMap(({ documents }) =>
      getLatestPerCourse(
        filterDocuments(documents, { type }),
        COURSES_PER_MONTH,
      ),
    );
}

export async function getPublishedDocumentDates() {
  return getPublishedViews().map(({ id, approvedAt }) => ({ id, approvedAt }));
}

export async function getDocumentById(
  id: string,
): Promise<DocumentView | null> {
  return getPublishedViews().find((document) => document.id === id) ?? null;
}

/** null khi người đăng đã xóa tài khoản. */
export async function getUploader({
  uploaderId,
}: Pick<Document, "uploaderId">): Promise<PublicProfile | null> {
  const user = uploaderId === null ? undefined : usersById.get(uploaderId);
  if (user === undefined) return null;
  const { id, nickname, avatarUrl, school } = user;
  return { id, nickname, avatarUrl, school };
}

/** Cùng môn trước, rồi môn trùng tên ở trường khác. */
export async function getRelatedDocuments(
  id: string,
  limit = 6,
): Promise<DocumentView[]> {
  const published = getPublishedViews();
  const current = published.find((document) => document.id === id);
  if (current === undefined) return [];

  const similarSlugs = new Set(
    findSimilarCourses(current.course, courses).map((course) => course.slug),
  );
  const others = published.filter((document) => document.id !== id);
  return [
    ...others.filter(({ courseSlug }) => courseSlug === current.courseSlug),
    ...others.filter(({ courseSlug }) => similarSlugs.has(courseSlug)),
  ].slice(0, limit);
}

/** Tài liệu khớp theo tên hoặc môn học. Mặc định xếp khớp nhất trước. */
export async function searchAll(
  query: string,
  filters: Omit<DocumentFilters, "query" | "courseSlug"> = {},
): Promise<SearchResults> {
  if (query.trim() === "") return { courses: [], documents: [] };
  return {
    courses: await getCourses({ school: filters.school, query }),
    documents: await getDocuments({ sort: "relevance", ...filters, query }),
  };
}

export async function getCurrentRankingTerm(): Promise<RankingTerm> {
  return getRankingTerm(MOCK_NOW);
}

/** Các kỳ chọn xem được, mới nhất đứng trước. */
export async function getRankingTerms(): Promise<RankingTerm[]> {
  const first = mockDocuments
    .flatMap(({ approvedAt }) => (approvedAt === null ? [] : [approvedAt]))
    .toSorted((a, b) => toTimestamp(a) - toTimestamp(b))[0];
  return listRankingTerms(first ?? MOCK_NOW, MOCK_NOW);
}

/** Chỉ trả LEADERBOARD_SIZE người đầu bảng. */
export async function getLeaderboard({
  term = getRankingTerm(MOCK_NOW),
}: { term?: RankingTerm } = {}): Promise<LeaderboardEntry[]> {
  return buildLeaderboard({
    users: mockUsers,
    documents: mockDocuments,
    votes: mockVotes,
    term,
    now: MOCK_NOW,
  }).slice(0, LEADERBOARD_SIZE);
}

// Hàm cho người đã đăng nhập. Backend phải lấy userId từ phiên, không tin client.

export async function getLibrary(userId: string): Promise<Library> {
  const bookmarkedIds = new Set(
    mockBookmarks
      .filter((bookmark) => bookmark.userId === userId)
      .map((bookmark) => bookmark.documentId),
  );
  const points = calculateTermPoints(
    mockDocuments,
    mockVotes,
    mockUsers,
    getRankingTerm(MOCK_NOW),
  );
  return {
    bookmarks: getPublishedViews().filter(({ id }) => bookmarkedIds.has(id)),
    contributions: mockDocuments
      .filter((document) => document.uploaderId === userId)
      .toSorted(byNewest)
      .map((document) => {
        const disputeId = getOpenDisputeId(document.id);
        return {
          document: toView(document),
          daysUntilDeletion: getDaysUntilDeletion(document),
          isDisputed: disputeId !== null,
          disputeId,
        };
      }),
    currentTermPoints: points.get(userId) ?? 0,
  };
}

function getDaysUntilDeletion(document: Document): number | null {
  if (document.status !== "rejected" || document.rejectedAt === null) {
    return null;
  }
  const deleteAt =
    toTimestamp(document.rejectedAt) + REJECTED_FILE_RETENTION_DAYS * DAY_MS;
  return Math.max(0, Math.ceil((deleteAt - toTimestamp(MOCK_NOW)) / DAY_MS));
}

/** Chỉ người đăng tài liệu xem được hồ sơ tranh chấp của mình. */
export async function getDispute(
  id: string,
  userId: string,
): Promise<{ request: TakedownRequest; document: DocumentView } | null> {
  const request = mockTakedownRequests.find((item) => item.id === id);
  const document = mockDocuments.find(
    (item) => item.id === request?.documentId && item.uploaderId === userId,
  );
  if (request === undefined || document === undefined) return null;
  return { request, document: toView(document) };
}

export async function getConsentLogs(userId: string): Promise<ConsentLog[]> {
  return mockConsentLogs.filter((log) => log.userId === userId);
}

// Hàm cho admin. Backend phải kiểm tra role ở server trước khi trả dữ liệu.

export interface AdminOverview {
  pendingDocuments: number;
  openReports: number;
  openTakedowns: number;
}

export async function getAdminOverview(): Promise<AdminOverview> {
  return {
    pendingDocuments: mockDocuments.filter(({ status }) => status === "pending")
      .length,
    openReports: mockReports.filter(({ status }) => status === "open").length,
    openTakedowns: mockTakedownRequests.filter(
      ({ resolvedAt }) => resolvedAt === null,
    ).length,
  };
}

/** Hàng đợi duyệt mặc định là "pending", tài liệu gửi trước đứng trước. */
export async function getAdminDocuments(
  status: DocumentStatus = "pending",
): Promise<DocumentView[]> {
  return mockDocuments
    .filter((document) => document.status === status)
    .toSorted((a, b) => toTimestamp(a.uploadedAt) - toTimestamp(b.uploadedAt))
    .map(toView);
}

/** Tài liệu ở mọi trạng thái, để hồ sơ và báo cáo tra được tên và người đăng. */
export async function getAllAdminDocuments(): Promise<DocumentView[]> {
  return mockDocuments.map(toView);
}

export async function getAdminReports(): Promise<Report[]> {
  return mockReports.toSorted(
    (a, b) => toTimestamp(b.createdAt) - toTimestamp(a.createdAt),
  );
}

export async function getAdminTakedowns(): Promise<TakedownRequest[]> {
  return mockTakedownRequests.toSorted(
    (a, b) => toTimestamp(b.receivedAt) - toTimestamp(a.receivedAt),
  );
}

export async function getAdminUsers(): Promise<User[]> {
  return [...mockUsers];
}

/** Môn được yêu cầu, nhiều tài khoản yêu cầu nhất đứng trước. */
export async function getAdminMissingCourses(
  school?: School,
): Promise<MissingCourse[]> {
  return courses
    .filter((course) => school === undefined || course.school === school)
    .flatMap((course) => {
      const dates = mockDocumentRequests
        .filter((request) => request.courseSlug === course.slug)
        .map((request) => request.createdAt)
        .toSorted((a, b) => toTimestamp(b) - toTimestamp(a));
      const lastRequestedAt = dates[0];
      return lastRequestedAt === undefined
        ? []
        : [{ course, requestCount: dates.length, lastRequestedAt }];
    })
    .toSorted((a, b) => b.requestCount - a.requestCount);
}

export async function getDemand() {
  return [];
}
