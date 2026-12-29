import type { CourseFilters } from "../course-filters";
import type { DocumentGroup, DocumentListFilters } from "../document-filters";
import type { LeaderboardEntry, RankingTerm } from "../scoring";
import type {
  Course,
  Document,
  DocumentType,
  IsoDateTime,
  School,
  User,
} from "../types";

export type DemandCourse = Pick<Course, "slug" | "code" | "name" | "school"> & {
  count: number;
};

export interface DocumentView extends Document {
  course: Course;
  /** null khi tài liệu đã được ẩn danh hóa. Bài của nhóm là `officialUserLabel`. */
  uploaderNickname: string | null;
  upvotes: number;
  downvotes: number;
  /** Đuôi tệp gốc, không có dấu chấm. null với tài liệu mẫu. */
  extension: string | null;
}

/** Phần hồ sơ ai cũng xem được. */
export type PublicProfile = Pick<
  User,
  "id" | "nickname" | "avatarUrl" | "school"
>;

export interface DocumentFilters extends Partial<DocumentListFilters> {
  courseSlug?: string;
  /** Chỉ lấy tài liệu khớp theo tên hoặc môn học. */
  query?: string;
  limit?: number;
}

export interface SearchResults {
  courses: Course[];
  documents: DocumentView[];
}

/** Hàm công khai: khách cũng gọi được, chỉ trả tài liệu published. */
export interface DataSource {
  getDemand(view?: "top" | "all"): Promise<DemandCourse[]>;
  getSchoolsWithCourses(): Promise<School[]>;
  getCourses(filters?: CourseFilters): Promise<Course[]>;
  getCourseBySlug(slug: string): Promise<Course | null>;
  /** Số tài liệu published theo slug của môn. Môn chưa có tài liệu không có khóa. */
  getPublishedDocumentCounts(): Promise<Record<string, number>>;
  /** Các kỳ học chọn được khi tải tài liệu lên, mới nhất đứng trước. */
  getStudyTerms(): Promise<string[]>;
  getDocuments(filters?: DocumentFilters): Promise<DocumentView[]>;
  /** Số tài liệu theo từng loại, kỳ và trường, để đếm mà không cần tải danh sách. */
  getDocumentGroups(
    filters?: Pick<DocumentFilters, "courseSlug" | "query">,
  ): Promise<DocumentGroup[]>;
  /** Tài liệu vừa duyệt của các tháng gần đây, mỗi môn một tài liệu mỗi tháng. */
  getRecentDocuments(type?: DocumentType): Promise<DocumentView[]>;
  getPublishedDocumentDates(): Promise<Pick<Document, "id" | "approvedAt">[]>;
  getDocumentById(id: string): Promise<DocumentView | null>;
  /** null khi người đăng đã xóa tài khoản. */
  getUploader(
    document: Pick<Document, "uploaderId">,
  ): Promise<PublicProfile | null>;
  /** Cùng môn trước, rồi môn trùng tên ở trường khác. */
  getRelatedDocuments(id: string, limit?: number): Promise<DocumentView[]>;
  /** Môn và tài liệu khớp từ khóa, khớp nhất đứng trước. */
  searchAll(
    query: string,
    filters?: Omit<DocumentFilters, "query" | "courseSlug">,
  ): Promise<SearchResults>;
  getCurrentRankingTerm(): Promise<RankingTerm>;
  /** Các kỳ chọn xem được, mới nhất đứng trước. */
  getRankingTerms(): Promise<RankingTerm[]>;
  /** Chỉ trả LEADERBOARD_SIZE người đầu bảng. */
  getLeaderboard(options?: { term?: RankingTerm }): Promise<LeaderboardEntry[]>;
}

/** Phần của tài liệu mà người đăng nhìn thấy trong tủ của mình. */
export interface ContributedDocument extends Omit<Document, "uploaderId"> {
  /** undefined ở chế độ mẫu. */
  hasFile?: boolean;
  tags?: readonly string[];
}

export interface Contribution<
  T extends ContributedDocument = ContributedDocument,
> {
  document: T;
  /** Số ngày còn lại trước khi file bị xóa, chỉ có với tài liệu bị từ chối. */
  daysUntilDeletion: number | null;
  /** Đang tranh chấp thì người đăng không được tự xóa. */
  isDisputed: boolean;
  /** Hồ sơ gỡ bỏ gần nhất, kể cả đã đóng. null khi chưa từng có. */
  disputeId: string | null;
}

export interface Library {
  bookmarks: DocumentView[];
  contributions: Contribution<DocumentView>[];
  currentTermPoints: number;
}

export interface MissingCourse {
  course: Course;
  requestCount: number;
  lastRequestedAt: IsoDateTime;
}
