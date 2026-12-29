import { storedFormat, semestersOfCourse } from "@/db/projections";
import { sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { courses, documents as d, user } from "@/db/schema";
import {
  anonymousUserLabel,
  officialUserLabel,
  schoolLabels,
} from "@/lib/labels";
import type { School } from "@/lib/types";
import { voteCount } from "@/modules/interaction/vote-count";

export const uploader = alias(user, "uploader");

export const publicUploaderId = sql<
  string | null
>`case when ${uploader.showOnLeaderboard} then ${d.uploaderId} end`;
/**
 * Tài liệu do nhóm VNUDocs đưa thẳng vào database. Bài đăng qua web luôn có bản
 * ghi cam kết, và bản ghi đó còn lại cả khi người đăng đã xóa tài khoản.
 */
export const isOfficialDocument = sql<boolean>`(${d.uploaderId} is null and ${d.id} not in (select l.document_id from consent_logs l where l.document_id is not null))`;

/** Các cột một dòng tài liệu cần, đọc kèm bảng `uploader`. */
export const documentColumns = {
  id: d.id,
  title: d.title,
  type: d.type,
  format: storedFormat,
  extension: d.extension,
  courseSlug: d.courseSlug,
  uploaderId: publicUploaderId,
  studyTerm: d.studyTerm,
  pageCount: d.pageCount,
  sizeBytes: d.sizeBytes,
  uploadedAt: d.uploadedAt,
  approvedAt: d.approvedAt,
  uploaderNickname: sql<
    string | null
  >`case when ${uploader.showOnLeaderboard} then ${uploader.nickname} when ${d.uploaderId} is not null then ${anonymousUserLabel} when ${isOfficialDocument} then ${officialUserLabel} end`,
  upvotes: voteCount(1),
  downvotes: voteCount(-1),
};

/** Như `DocumentView`, đọc kèm bảng `courses` và `uploader`. */
export const documentViewColumns = {
  ...documentColumns,
  status: d.status,
  rejectedAt: d.rejectedAt,
  rejectionReason: d.rejectionReason,
  course: {
    scope: courses.scope,
    slug: courses.slug,
    code: courses.code,
    name: courses.name,
    school: courses.school,
    credits: courses.credits,
    semesters: semestersOfCourse,
    aliases: sql<
      string[]
    >`array(select a.alias from course_aliases a where a.course_slug=${courses.slug} order by a.alias)`,
  },
};

/** Trường do quản trị viên thêm mà giao diện chưa có tên thì xếp vào trường khác. */
export const toSchool = (code: string): School =>
  Object.hasOwn(schoolLabels, code) ? (code as School) : "OTHER";

export const withSchool = <T extends { course: { school: string } }>(
  row: T,
) => ({
  ...row,
  course: { ...row.course, school: toSchool(row.course.school) },
});
