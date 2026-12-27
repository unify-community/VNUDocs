"use client";

import { createContext, use, type ReactNode } from "react";
import { isOpenCase } from "@/lib/admin-queue";
import type { DocumentView, MissingCourse } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";
import { applyLock, useLockChanges } from "@/lib/session/account-locks";
import { useAvatarChanges } from "@/lib/session/account-setup";
import {
  applyCourseChanges,
  applyReportStatus,
  useCourseChanges,
  useReportStatuses,
} from "@/lib/session/admin-changes";
import { useDocumentChanges } from "@/lib/session/document-changes";
import {
  useDeletedDocuments,
  useSubmittedDocuments,
} from "@/lib/session/own-documents";
import { mergeCases, useTakedownRecords } from "@/lib/session/takedown-store";
import type { Course, Report, TakedownRequest, User } from "@/lib/types";

/** Dữ liệu đọc ở server, chưa có phần đã đổi trong trình duyệt này. */
export interface AdminSource {
  documents: DocumentView[];
  reports: Report[];
  takedowns: TakedownRequest[];
  users: User[];
  courses: Course[];
  missingCourses: MissingCourse[];
  isSample: boolean;
}

const AdminContext = createContext<AdminSource | null>(null);

export function AdminDataProvider({
  source,
  children,
}: {
  source: AdminSource;
  children: ReactNode;
}) {
  return <AdminContext value={source}>{children}</AdminContext>;
}

/** Dữ liệu quản trị sau mọi việc đã làm trong trình duyệt này. */
export function useAdminData() {
  const source = use(AdminContext);
  if (source === null) throw new Error("Thiếu AdminDataProvider");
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

  const cases = mergeCases(source.takedowns, records);
  const reports = source.reports.map((report) =>
    applyReportStatus(report, statuses),
  );
  const users = source.users.map((user) => {
    const avatar = avatars[user.id];
    return {
      ...applyLock(user, locks),
      avatarUrl: avatar === undefined ? user.avatarUrl : avatar || null,
    };
  });
  const pendingDocuments = documents
    .filter(({ status }) => status === "pending")
    .toSorted((a, b) => Date.parse(a.uploadedAt) - Date.parse(b.uploadedAt));

  return {
    isSample: source.isSample,
    documents,
    /** Gửi trước đứng trước. */
    pendingDocuments,
    cases,
    openCases: cases.filter(isOpenCase),
    reports,
    openReports: reports.filter(({ status }) => status === "open"),
    users,
    courses,
    missingCourses: source.missingCourses.map((item) => ({
      ...item,
      course: coursesBySlug.get(item.course.slug) ?? item.course,
    })),
    getDocument: (id: string) => documentsById.get(id),
    /** Người đăng đã tự xóa thì hồ sơ vẫn còn, nhưng không còn tên. */
    getDocumentTitle: (id: string) => {
      const title = documentsById.get(id)?.title;
      return title === undefined
        ? "Tài liệu đã bị xóa"
        : stripSamplePrefix(title);
    },
    getUser: (id: string | null) => users.find((user) => user.id === id),
  };
}
