// DỮ LIỆU MẪU: không phải người dùng, tài liệu hay hồ sơ thật.
import type { Bookmark, DocumentRequest, Report } from "../../types";

export const mockBookmarks: readonly Bookmark[] = [
  {
    userId: "user-01",
    documentId: "tai-lieu-mau-02",
    createdAt: "2026-07-10T21:00:00+07:00",
  },
  {
    userId: "user-01",
    documentId: "tai-lieu-mau-06",
    createdAt: "2026-02-05T21:00:00+07:00",
  },
  {
    userId: "user-01",
    documentId: "tai-lieu-mau-28",
    createdAt: "2026-05-15T21:00:00+07:00",
  },
  {
    userId: "user-02",
    documentId: "tai-lieu-mau-01",
    createdAt: "2026-01-16T21:00:00+07:00",
  },
  {
    userId: "user-03",
    documentId: "tai-lieu-mau-11",
    createdAt: "2026-09-12T21:00:00+07:00",
  },
  {
    userId: "user-09",
    documentId: "tai-lieu-mau-04",
    createdAt: "2026-10-01T21:00:00+07:00",
  },
  {
    userId: "user-12",
    documentId: "tai-lieu-mau-14",
    createdAt: "2026-09-01T21:00:00+07:00",
  },
];

export const mockReports: readonly Report[] = [
  {
    id: "bao-cao-mau-01",
    documentId: "tai-lieu-mau-29",
    reporterId: "user-03",
    reason: "personal_data",
    details: "[Mẫu] Trang 2 còn tên và mã sinh viên.",
    status: "resolved",
    createdAt: "2026-10-20T21:00:00+07:00",
  },
  {
    id: "bao-cao-mau-02",
    documentId: "tai-lieu-mau-07",
    reporterId: "user-05",
    reason: "wrong_information",
    details: "[Mẫu] Tài liệu gắn sai kỳ học.",
    status: "open",
    createdAt: "2026-12-22T21:00:00+07:00",
  },
  {
    id: "bao-cao-mau-03",
    documentId: "tai-lieu-mau-11",
    reporterId: "user-02",
    reason: "copyright",
    details: "[Mẫu] Chưa thấy giảng viên cho phép công khai.",
    status: "open",
    createdAt: "2026-12-24T21:00:00+07:00",
  },
  {
    id: "bao-cao-mau-04",
    documentId: "tai-lieu-mau-16",
    reporterId: "user-08",
    reason: "other",
    details: "[Mẫu] Báo cáo nhầm.",
    status: "dismissed",
    createdAt: "2026-11-05T21:00:00+07:00",
  },
];

export const mockDocumentRequests: readonly DocumentRequest[] = [
  {
    userId: "user-01",
    courseSlug: "uet-cs3136",
    createdAt: "2026-11-01T21:00:00+07:00",
  },
  {
    userId: "user-02",
    courseSlug: "uet-cs3136",
    createdAt: "2026-11-03T21:00:00+07:00",
  },
  {
    userId: "user-03",
    courseSlug: "uet-cs3136",
    createdAt: "2026-12-02T21:00:00+07:00",
  },
  {
    userId: "user-05",
    courseSlug: "uet-mat1052",
    createdAt: "2026-10-12T21:00:00+07:00",
  },
  {
    userId: "user-08",
    courseSlug: "uet-mat1052",
    createdAt: "2026-12-15T21:00:00+07:00",
  },
  {
    userId: "user-04",
    courseSlug: "uet-ai2010",
    createdAt: "2026-12-20T21:00:00+07:00",
  },
];
