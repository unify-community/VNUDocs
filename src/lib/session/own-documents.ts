import { use } from "react";
import type { Contribution, DocumentView, Library } from "@/lib/data";
import { MOCK_NOW } from "@/lib/data/mock/now";
import { dropPickedFile, keepPickedFile } from "@/lib/picked-files";
import {
  documentFormatLabels,
  documentStatusLabels,
  documentTypeLabels,
} from "@/lib/labels";
import type { Document, User } from "@/lib/types";
import type { DeletionMode } from "./account-setup";
import { createRecordStore, isTrue } from "./browser-store";
import { addConsentLog } from "./consent-logs";
import { clearModeration, useDocumentChanges } from "./document-changes";
import { isMockMode } from "./mock-mode";
import { courseSeeds, loadMockLibrary, takedownSeeds } from "./mock-source";
import { useSession } from "./session-provider";
import {
  mergeCases,
  useTakedownRecords,
  type TakedownCase,
} from "./takedown-store";

const isKey = (labels: object, value: unknown) =>
  typeof value === "string" && Object.hasOwn(labels, value);
const isText = (value: unknown) => typeof value === "string";
const isTextOrNull = (value: unknown) => value === null || isText(value);

const coursesBySlug = new Map(
  courseSeeds.map((course) => [course.slug, course]),
);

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

/** Biểu mẫu chưa nối với API nên chỉ chế độ mẫu mới gửi thử được. */
export const canSubmitDocuments = isMockMode;

/**
 * Có `id` là gửi lại tài liệu bị từ chối, không thì là tài liệu mới. `file` là
 * null khi giữ tệp của lần gửi trước.
 */
export function submitDocument(
  userId: string,
  input: SubmissionInput,
  file: { source: Blob; fileName: string } | null,
  id: string = crypto.randomUUID(),
) {
  clearModeration(id);
  if (file !== null) keepPickedFile(id, file.source, file.fileName);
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
  dropPickedFile(id);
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
  const library = libraries.get(userId) ?? loadMockLibrary(userId);
  libraries.set(userId, library);
  return library;
}

/** Tài liệu vừa gửi thì chưa có vote. */
function toSubmittedView(document: Document, nickname: string): DocumentView {
  const course = coursesBySlug.get(document.courseSlug);
  if (course === undefined) {
    throw new Error(`Không tìm thấy môn học: ${document.courseSlug}`);
  }
  return {
    ...document,
    course,
    extension: null,
    uploaderNickname: nickname,
    upvotes: 0,
    downvotes: 0,
  };
}

function toContribution(document: Document, nickname: string): Contribution {
  return {
    document: toSubmittedView(document, nickname),
    daysUntilDeletion: null,
    isDisputed: false,
    disputeId: null,
  };
}

/** Mọi tài liệu gửi trong trình duyệt này, cho khu quản trị. */
export function useSubmittedDocuments(
  users: readonly Pick<User, "id" | "nickname">[],
): DocumentView[] {
  const submissions = submissionStore.useValue();
  return Object.values(submissions).map((document) =>
    toSubmittedView(
      document,
      users.find(({ id }) => id === document.uploaderId)?.nickname ?? "",
    ),
  );
}

/** Tệp bị từ chối được giữ 30 ngày. */
const REJECTED_FILE_DAYS = 30;

/** Mọi hồ sơ gỡ bỏ, gồm hồ sơ mẫu và phần đã đổi trong trình duyệt này. */
const useCases = () => mergeCases(takedownSeeds, useTakedownRecords());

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
  const applyChanges = useDocumentChanges();
  const cases = useCases();
  if (user === null) return [];

  const update = (contribution: Contribution): Contribution => {
    const document = applyChanges(contribution.document);
    const wasRejected = contribution.document.status === "rejected";
    // Yêu cầu không được chấp nhận thì người đăng không cần biết.
    const [dispute] = cases.filter(
      ({ documentId, status }) =>
        documentId === document.id && status !== "dismissed",
    );
    return {
      document,
      daysUntilDeletion:
        document.status !== "rejected"
          ? null
          : wasRejected
            ? contribution.daysUntilDeletion
            : REJECTED_FILE_DAYS,
      isDisputed: dispute !== undefined && dispute.resolvedAt === null,
      disputeId: dispute?.id ?? null,
    };
  };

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
  ]
    .filter(
      ({ document }) =>
        document.status !== "uploading" && deleted[document.id] === undefined,
    )
    .map(update);
}

/** Các hồ sơ gỡ bỏ nhắm vào tài liệu của người đang đăng nhập. */
export function useOwnDisputes(): TakedownCase[] {
  const contributions = useContributions();
  const ids = new Set(contributions.map(({ document }) => document.id));
  return useCases().filter(({ documentId }) => ids.has(documentId));
}

/** null khi mã hồ sơ lạ hoặc tài liệu không phải của người đang xem. */
export function useOwnDispute(
  id: string,
): { dispute: TakedownCase; document: DocumentView } | null {
  const contributions = useContributions();
  const dispute = useCases().find((item) => item.id === id);
  const contribution = contributions.find(
    ({ document }) => document.id === dispute?.documentId,
  );
  if (dispute === undefined || contribution === undefined) return null;
  return { dispute, document: contribution.document };
}
