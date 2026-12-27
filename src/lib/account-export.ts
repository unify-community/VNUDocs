import type { Contribution } from "./data";
import { isAuthorityCase, type TakedownRecord } from "./takedown";
import type { ConsentLog, IsoDateTime, User } from "./types";
import type { VoteChoice } from "./votes";

export interface OwnActivity {
  votes: { documentId: string; value: Exclude<VoteChoice, 0> }[];
  bookmarkedDocumentIds: string[];
  reportedDocumentIds: string[];
  requestedCourseSlugs: string[];
}

export interface AccountExportInput extends OwnActivity {
  user: User;
  contributions: readonly Contribution[];
  consentLogs: readonly ConsentLog[];
  disputes: readonly (TakedownRecord & { id: string })[];
  exportedAt: IsoDateTime;
  isSample: boolean;
}

/**
 * Dữ liệu của một tài khoản để người đó tải về. Không có thông tin của người
 * khác: bên yêu cầu gỡ bỏ chỉ còn mã hồ sơ, trạng thái và các mốc thời gian.
 */
export function buildAccountExport({
  user,
  contributions,
  consentLogs,
  disputes,
  exportedAt,
  isSample,
  ...activity
}: AccountExportInput) {
  const { id, nickname, school, faculty, cohort } = user;
  return {
    note: isSample
      ? "Dữ liệu mẫu của bản xem thử VNUDocs, không phải của một người thật."
      : "Dữ liệu tài khoản VNUDocs của bạn.",
    exportedAt,
    profile: {
      id,
      nickname,
      school,
      faculty,
      cohort,
      avatarUrl: user.avatarUrl,
      showOnLeaderboard: user.showOnLeaderboard,
      lock: user.lock,
    },
    documents: contributions.map(({ document }) => ({
      id: document.id,
      title: document.title,
      type: document.type,
      format: document.format,
      status: document.status,
      courseSlug: document.courseSlug,
      studyTerm: document.studyTerm,
      pageCount: document.pageCount,
      sizeBytes: document.sizeBytes,
      uploadedAt: document.uploadedAt,
      approvedAt: document.approvedAt,
      rejectedAt: document.rejectedAt,
      rejectionReason: document.rejectionReason,
    })),
    ...activity,
    consents: consentLogs.map((log) => ({
      docType: log.docType,
      version: log.version,
      purpose: log.purpose,
      action: log.action,
      documentId: log.documentId,
      createdAt: log.createdAt,
    })),
    disputes: disputes.map((dispute) => ({
      id: dispute.id,
      documentId: dispute.documentId,
      track: dispute.track,
      isFromAuthority: isAuthorityCase(dispute),
      status: dispute.status,
      receivedAt: dispute.receivedAt,
      hiddenAt: dispute.hiddenAt,
      counterDeadlineAt: dispute.counterDeadlineAt,
      counteredAt: dispute.counteredAt,
      counterRejection: dispute.counterRejection,
      resolvedAt: dispute.resolvedAt,
    })),
  };
}
