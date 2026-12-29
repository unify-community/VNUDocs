// Lớp truy cập dữ liệu công khai. Trang chỉ gọi các hàm ở đây.
import type { DataSource } from "./types";

export type {
  ContributedDocument,
  Contribution,
  DemandCourse,
  DocumentFilters,
  DocumentView,
  Library,
  MissingCourse,
  PublicProfile,
  SearchResults,
} from "./types";

// Viết thẳng điều kiện ở đây để bản production bỏ hẳn nhánh dữ liệu mẫu.
export const isSampleData =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_MOCK_SESSION === "true";

// Chọn một lần. Nguồn thật lỗi thì ném ra, không chuyển sang dữ liệu mẫu.
const source: DataSource =
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_MOCK_SESSION === "true"
    ? await import("./sample")
    : await import("./database");

export const {
  getDemand,
  getSchoolsWithCourses,
  getCourses,
  getCourseBySlug,
  getPublishedDocumentCounts,
  getStudyTerms,
  getDocuments,
  getDocumentGroups,
  getRecentDocuments,
  getPublishedDocumentDates,
  getDocumentById,
  getUploader,
  getRelatedDocuments,
  searchAll,
  getCurrentRankingTerm,
  getRankingTerms,
  getLeaderboard,
} = source;
