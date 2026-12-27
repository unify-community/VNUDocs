import { use } from "react";
import { getLibrary, type Contribution, type Library } from "@/lib/data";
import { courses } from "@/lib/data/courses";
import { MOCK_NOW } from "@/lib/data/mock/now";
import {
  documentFormatLabels,
  documentStatusLabels,
  documentTypeLabels,
} from "@/lib/labels";
import type { Document } from "@/lib/types";
import type { DeletionMode } from "./account-setup";
import { createRecordStore, isTrue } from "./browser-store";
import { addConsentLog } from "./consent-logs";
import { useSession } from "./session-provider";

const isKey = (labels: object, value: unknown) =>
  typeof value === "string" && Object.hasOwn(labels, value);
const isText = (value: unknown) => typeof value === "string";
const isTextOrNull = (value: unknown) => value === null || isText(value);

const coursesBySlug = new Map(courses.map((course) => [course.slug, course]));

function isDocument(value: unknown): value is Document {
  if (typeof value !== "object" || value === null) return false;
  const document = value as Record<keyof Document, unknown>;
  return (
    isText(document.id) &&
    isText(document.title) &&
    isKey(documentTypeLabels, document.type) &&
    isKey(documentFormatLabels, document.format) &&
    isKey(documentStatusLabels, document.status) &&
    isText(document.uploadedAt) &&
    typeof document.courseSlug === "string" &&
    coursesBySlug.has(document.courseSlug) &&
    isTextOrNull(document.uploaderId) &&
    isTextOrNull(document.studyTerm) &&
    typeof document.sizeBytes === "number" &&
    (document.pageCount === null || typeof document.pageCount === "number")
  );
}

/**
 * Tài liệu đã gửi hoặc gửi lại trong trình duyệt này. Chỉ có thông tin mô tả,
 * không có nội dung tệp.
 */
const submissionStore = createRecordStore(
  "vnudocs:mock-submissions",
  isDocument,
);
const deletedDocumentStore = createRecordStore(
  "vnudocs:mock-deleted-documents",
  isTrue,
);

/** Phần người gửi khai và phần đọc được từ tệp. */
export type SubmissionInput = Pick<
  Document,
  | "title"
  | "type"
  | "format"
  | "courseSlug"
  | "studyTerm"
  | "pageCount"
  | "sizeBytes"
>;

/** Chưa có máy chủ nên chỉ bản phát triển mới gửi thử được. */
export const canSubmitDocuments = process.env.NODE_ENV === "development";

/** Có `id` là gửi lại tài liệu bị từ chối, không thì là tài liệu mới. */
export function submitDocument(
  userId: string,
  input: SubmissionInput,
  id: string = crypto.randomUUID(),
) {
  submissionStore.setItem(id, {
    ...input,
    id,
    status: "pending",
    uploaderId: userId,
    uploadedAt: MOCK_NOW,
    approvedAt: null,
    rejectedAt: null,
    rejectionReason: null,
  });
  addConsentLog({
    userId,
    documentId: id,
    docType: "upload_commitment",
    action: "accepted",
  });
}

export function deleteDocument(id: string) {
  deletedDocumentStore.setItem(id, true);
  submissionStore.removeItems((key) => key === id);
}

/** Xử lý tài liệu đã gửi trong trình duyệt này khi tài khoản bị xóa. */
export function releaseSubmissions(userId: string, mode: DeletionMode) {
  if (mode === "delete") {
    submissionStore.removeItems((_, { uploaderId }) => uploaderId === userId);
    return;
  }
  for (const [id, document] of Object.entries(submissionStore.get())) {
    if (document.uploaderId === userId) {
      submissionStore.setItem(id, { ...document, uploaderId: null });
    }
  }
}

const libraries = new Map<string, Promise<Library>>();

/** `use` cần cùng một promise ở mọi lần render. */
function loadLibrary(userId: string) {
  const library = libraries.get(userId) ?? getLibrary(userId);
  libraries.set(userId, library);
  return library;
}

/** Tài liệu vừa gửi thì chưa có vote, chưa bị từ chối hay tranh chấp. */
function toContribution(document: Document, nickname: string): Contribution {
  const course = coursesBySlug.get(document.courseSlug);
  if (course === undefined) {
    throw new Error(`Không tìm thấy môn học: ${document.courseSlug}`);
  }
  return {
    document: {
      ...document,
      course,
      uploaderNickname: nickname,
      upvotes: 0,
      downvotes: 0,
    },
    daysUntilDeletion: null,
    isDisputed: false,
    disputeId: null,
  };
}

/** Id các tài liệu người dùng đã tự xóa trong trình duyệt này. */
export const useDeletedDocuments = deletedDocumentStore.useValue;

/**
 * Tài liệu của người đang đăng nhập, mới gửi đứng trước. Phải nằm trong
 * Suspense. Bản đang tải lên dở không hiện ở đây.
 */
export function useContributions(): Contribution[] {
  const { user, isRecreated } = useSession();
  const submissions = submissionStore.useValue();
  const deleted = useDeletedDocuments();
  if (user === null) return [];

  const existing = isRecreated ? [] : use(loadLibrary(user.id)).contributions;
  const existingIds = new Set(existing.map(({ document }) => document.id));
  const added = Object.values(submissions).filter(
    ({ id, uploaderId }) => uploaderId === user.id && !existingIds.has(id),
  );
  return [
    ...added
      .toReversed()
      .map((document) => toContribution(document, user.nickname)),
    ...existing.map((contribution) => {
      const resubmitted = submissions[contribution.document.id];
      return resubmitted === undefined
        ? contribution
        : toContribution(resubmitted, user.nickname);
    }),
  ].filter(
    ({ document }) =>
      document.status !== "uploading" && deleted[document.id] === undefined,
  );
}
