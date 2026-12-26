// Lớp truy cập dữ liệu. Trang chỉ gọi các hàm ở đây, không import từ ./mock.
// Backend sẽ thay phần thân hàm, giữ nguyên chữ ký.
import {
  buildLeaderboard,
  calculateTermPoints,
  getEffectiveVotes,
  getRankingTerm,
  listRankingTerms,
  toTimestamp,
  type LeaderboardEntry,
  type RankingTerm,
} from "../scoring";
import { findSimilarCourses, matchesText, searchCourses } from "../search";
import type {
  ConsentLog,
  Course,
  Document,
  DocumentStatus,
  DocumentType,
  IsoDateTime,
  Report,
  School,
  Semester,
  TakedownRequest,
  User,
} from "../types";
import { courses } from "./courses";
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

/** Backend đổi thành false khi đã có dữ liệu thật. */
export const isSampleData = true;

const DAY_MS = 24 * 60 * 60 * 1000;
const REJECTED_FILE_RETENTION_DAYS = 30;

export interface DocumentView extends Document {
  course: Course;
  /** null khi tài liệu đã được ẩn danh hóa. */
  uploaderNickname: string | null;
  upvotes: number;
  downvotes: number;
}

export interface CourseFilters {
  school?: School;
  semester?: Semester;
  query?: string;
}

export interface DocumentFilters {
  school?: School;
  courseSlug?: string;
  type?: DocumentType;
  studyTerm?: string;
  lecturer?: string;
  sort?: "newest" | "upvotes";
  limit?: number;
}

export interface CourseShelf {
  courses: Course[];
  /** Tổng số môn của học kỳ, kể cả môn không nằm trong courses. */
  total: number;
}

export interface SearchResults {
  courses: Course[];
  documents: DocumentView[];
}

export interface Contribution {
  document: DocumentView;
  /** Số ngày còn lại trước khi file bị xóa, chỉ có với tài liệu bị từ chối. */
  daysUntilDeletion: number | null;
  /** Đang tranh chấp thì người đăng không được tự xóa. */
  isDisputed: boolean;
}

export interface Library {
  bookmarks: DocumentView[];
  contributions: Contribution[];
  currentTermPoints: number;
}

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
    uploaderNickname: uploader?.nickname ?? null,
    upvotes: votes.filter((vote) => vote.value === 1).length,
    downvotes: votes.filter((vote) => vote.value === -1).length,
  };
}

function byNewest(a: Document, b: Document): number {
  return (
    toTimestamp(b.approvedAt ?? b.uploadedAt) -
      toTimestamp(a.approvedAt ?? a.uploadedAt) || a.id.localeCompare(b.id)
  );
}

function getPublishedViews(): DocumentView[] {
  return mockDocuments
    .filter((document) => document.status === "published")
    .toSorted(byNewest)
    .map(toView);
}

function isDisputed(documentId: string): boolean {
  return mockTakedownRequests.some(
    (request) =>
      request.documentId === documentId && request.resolvedAt === null,
  );
}

// Hàm công khai: khách cũng gọi được, chỉ trả tài liệu published.

export async function getSchoolsWithCourses(): Promise<School[]> {
  return [...new Set(courses.map((course) => course.school))];
}

export async function getCourses({
  school,
  semester,
  query = "",
}: CourseFilters = {}): Promise<Course[]> {
  const matched = query.trim() === "" ? courses : searchCourses(courses, query);
  return matched.filter(
    (course) =>
      (school === undefined || course.school === school) &&
      (semester === undefined || course.semesters.includes(semester)),
  );
}

export async function getCourseBySlug(slug: string): Promise<Course | null> {
  return coursesBySlug.get(slug) ?? null;
}

/** Các môn của một học kỳ, môn có nhiều tài liệu published đứng trước. */
export async function getCourseShelf(
  semester: Semester,
  limit: number,
): Promise<CourseShelf> {
  const counts = Map.groupBy(getPublishedViews(), (view) => view.courseSlug);
  const countOf = ({ slug }: Course) => counts.get(slug)?.length ?? 0;
  const matched = await getCourses({ semester });
  return {
    courses: matched
      .toSorted(
        (a, b) => countOf(b) - countOf(a) || a.code.localeCompare(b.code),
      )
      .slice(0, limit),
    total: matched.length,
  };
}

export async function getDocuments({
  school,
  courseSlug,
  type,
  studyTerm,
  lecturer,
  sort = "newest",
  limit,
}: DocumentFilters = {}): Promise<DocumentView[]> {
  const documents = getPublishedViews().filter(
    (document) =>
      (school === undefined || document.course.school === school) &&
      (courseSlug === undefined || document.courseSlug === courseSlug) &&
      (type === undefined || document.type === type) &&
      (studyTerm === undefined || document.studyTerm === studyTerm) &&
      (lecturer === undefined || document.lecturer === lecturer),
  );
  if (sort === "upvotes") documents.sort((a, b) => b.upvotes - a.upvotes);
  return documents.slice(0, limit);
}

export async function getDocumentById(
  id: string,
): Promise<DocumentView | null> {
  return getPublishedViews().find((document) => document.id === id) ?? null;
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

/** Tài liệu khớp theo tiêu đề, giảng viên hoặc môn học. */
export async function searchAll(
  query: string,
  filters: Omit<DocumentFilters, "limit"> = {},
): Promise<SearchResults> {
  const matchedCourses = await getCourses({ school: filters.school, query });
  if (query.trim() === "") return { courses: [], documents: [] };

  const slugs = new Set(matchedCourses.map((course) => course.slug));
  const documents = await getDocuments(filters);
  return {
    courses: matchedCourses,
    documents: documents.filter(
      (document) =>
        slugs.has(document.courseSlug) ||
        matchesText(document.title, query) ||
        matchesText(document.lecturer ?? "", query),
    ),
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

export async function getLeaderboard({
  term = getRankingTerm(MOCK_NOW),
}: { term?: RankingTerm } = {}): Promise<LeaderboardEntry[]> {
  return buildLeaderboard({
    users: mockUsers,
    documents: mockDocuments,
    votes: mockVotes,
    term,
    now: MOCK_NOW,
  });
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
      .map((document) => ({
        document: toView(document),
        daysUntilDeletion: getDaysUntilDeletion(document),
        isDisputed: isDisputed(document.id),
      })),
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

export interface MissingCourse {
  course: Course;
  requestCount: number;
  lastRequestedAt: IsoDateTime;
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
