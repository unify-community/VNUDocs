import { formatDate } from "./format";
import { lockLevelLabels, userRoleLabels } from "./labels";
import { isUserLocked } from "./scoring";
import type {
  AccountLock,
  Course,
  IsoDateTime,
  LockLevel,
  ReportReason,
  School,
  User,
} from "./types";

export const ADMIN_TEXT_MAX = 500;

/** Báo cáo thuộc luồng A của Chính sách gỡ bỏ. */
const urgentReasons: readonly ReportReason[] = [
  "confidential_exam",
  "personal_data",
  "malware",
];
export const isUrgentReason = (reason: ReportReason) =>
  urgentReasons.includes(reason);

/** Câu báo lỗi của ô lý do, undefined khi hợp lệ. Đếm ký tự như máy chủ. */
function getReasonError(
  text: string,
  missing: string,
  maxLength = ADMIN_TEXT_MAX,
): string | undefined {
  const { length } = text.trim();
  if (length === 0) return missing;
  if (length > maxLength) {
    return `Viết tối đa ${maxLength} ký tự, đang có ${length}.`;
  }
}

/* Từ chối tài liệu */

export const rejectionReasons = [
  "Trùng tài liệu đã đăng",
  "Mờ, thiếu trang hoặc không đọc được",
  "Chưa được phép chia sẻ công khai",
  "Sai môn hoặc sai loại",
  "Đề thi do AI tạo ra",
  "Tài liệu do AI tạo ra",
  "Nội dung không được phép đăng",
] as const;

/** Lý do chọn sẵn đứng trước phần này, cả hai gộp lại vẫn trong giới hạn. */
export const REJECTION_DETAILS_MAX = 450;

export interface RejectionDraft {
  reason: string | null;
  details: string;
}

export function getRejectionErrors({ reason, details }: RejectionDraft): {
  reason?: string;
  details?: string;
} {
  return {
    reason: reason === null ? "Chọn một lý do." : undefined,
    details: getReasonError(
      details,
      "Nói rõ chỗ cần sửa để người đăng biết.",
      REJECTION_DETAILS_MAX,
    ),
  };
}

/** Lỗi của ô lý do bác phản đối, undefined khi hợp lệ. */
export const getCounterRejectionError = (reason: string) =>
  getReasonError(reason, "Ghi vì sao phản đối không hợp lệ.");

/** Câu người đăng đọc ở tủ tài liệu. */
export const formatRejection = ({ reason, details }: RejectionDraft) =>
  `${reason}. ${details.trim()}`;

/* Xử lý tài khoản */

export const MIN_LOCK_DAYS = 7;
export const MAX_LOCK_DAYS = 30;

export interface LockDraft {
  /** "none" là mở khóa hoặc bỏ cảnh cáo, null là giữ nguyên mức hiện tại. */
  level: LockLevel | "none" | null;
  days: string;
  reason: string;
  removesAvatar: boolean;
}

/** Không tự xử lý chính mình và không khóa quản trị viên khác. */
export const canModerateUser = (
  user: Pick<User, "id" | "role">,
  adminId: string,
) => user.role !== "admin" && user.id !== adminId;

export function getLockErrors({
  level,
  days,
  reason,
  removesAvatar,
}: LockDraft): { level?: string; days?: string; reason?: string } {
  const count = /^\d+$/.test(days.trim()) ? Number(days) : Number.NaN;
  return {
    level:
      level === null && !removesAvatar
        ? "Chọn một mức xử lý hoặc gỡ ảnh đại diện."
        : undefined,
    days:
      level === "temporary" &&
      !(count >= MIN_LOCK_DAYS && count <= MAX_LOCK_DAYS)
        ? `Nhập số ngày từ ${MIN_LOCK_DAYS} đến ${MAX_LOCK_DAYS}.`
        : undefined,
    reason: getReasonError(reason, "Ghi lý do, người dùng sẽ đọc được."),
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Phần khóa cần lưu. Gọi khi biểu mẫu đã hợp lệ và có chọn mức. */
export function toLockChange(
  { level, days, reason }: LockDraft & { level: LockLevel | "none" },
  now: IsoDateTime,
): Omit<AccountLock, "level"> & { level: LockLevel | null } {
  return {
    level: level === "none" ? null : level,
    reason: reason.trim(),
    unlockAt:
      level === "temporary"
        ? new Date(Date.parse(now) + Number(days) * DAY_MS).toISOString()
        : null,
  };
}

export type AccountState = "normal" | "warning" | "locked";

/** Khóa tạm đã hết hạn thì tài khoản trở lại bình thường. */
export function getAccountState(
  user: Pick<User, "lock">,
  now: IsoDateTime,
): AccountState {
  if (isUserLocked(user, now)) return "locked";
  return user.lock?.level === "warning" ? "warning" : "normal";
}

export function getAccountLabel(
  user: Pick<User, "role" | "lock">,
  now: IsoDateTime,
): string {
  if (user.role === "admin") return userRoleLabels.admin;
  const state = getAccountState(user, now);
  if (state === "normal" || user.lock === null) return "Bình thường";
  const { level, unlockAt } = user.lock;
  return level === "temporary" && unlockAt !== null
    ? `Khóa tới ${formatDate(unlockAt)}`
    : lockLevelLabels[level];
}

/* Môn học */

export interface CourseDraft {
  code: string;
  name: string;
  aliases: string;
  credits: string;
  school: School | null;
}

export const courseFields = [
  "code",
  "name",
  "aliases",
  "credits",
  "school",
] as const;
export type CourseField = (typeof courseFields)[number];

const MAX_CREDITS = 20;
const CODE_MAX = 40;
const NAME_MAX = 200;
const ALIAS_MAX_COUNT = 20;
const ALIAS_MAX_LENGTH = 100;

function getAliasesError(text: string): string | undefined {
  const aliases = parseAliases(text);
  if (aliases.length > ALIAS_MAX_COUNT) {
    return `Ghi tối đa ${ALIAS_MAX_COUNT} tên tắt.`;
  }
  if (aliases.some(({ length }) => length > ALIAS_MAX_LENGTH)) {
    return `Mỗi tên tắt dài tối đa ${ALIAS_MAX_LENGTH} ký tự.`;
  }
}

/** "uet.mat 1041" và "UET.MAT1041" là một mã. */
const toCodeKey = (code: string) => code.replace(/\s/g, "").toUpperCase();

export const parseAliases = (text: string): string[] => [
  ...new Set(
    text
      .split(",")
      .map((alias) => alias.trim())
      .filter((alias) => alias !== ""),
  ),
];

export function getCourseErrors(
  { code, name, aliases, credits, school }: CourseDraft,
  courses: readonly Course[],
  /** Môn đang sửa, null khi thêm môn mới. */
  editedSlug: string | null,
): Partial<Record<CourseField, string>> {
  const errors: Partial<Record<CourseField, string>> = {};
  const key = toCodeKey(code);
  if (key === "") errors.code = "Nhập mã môn.";
  else if (key.length > CODE_MAX) {
    errors.code = `Mã môn dài tối đa ${CODE_MAX} ký tự.`;
  } else if (!/^[A-Z0-9]+([.-][A-Z0-9]+)*$/.test(key)) {
    errors.code = "Mã môn chỉ gồm chữ không dấu, số, dấu chấm và gạch ngang.";
  } else {
    const other = courses.find(
      (course) =>
        course.slug !== editedSlug &&
        course.school === school &&
        toCodeKey(course.code) === key,
    );
    if (other !== undefined) {
      errors.code = `Mã này đã dùng cho môn ${other.name} cùng trường.`;
    }
  }
  if (name.trim() === "") errors.name = "Nhập tên môn.";
  else if (name.trim().length > NAME_MAX) {
    errors.name = `Tên môn dài tối đa ${NAME_MAX} ký tự.`;
  }
  const aliasesError = getAliasesError(aliases);
  if (aliasesError !== undefined) errors.aliases = aliasesError;
  const count = /^\d+$/.test(credits.trim()) ? Number(credits) : 0;
  if (count < 1 || count > MAX_CREDITS) {
    errors.credits = `Nhập số tín chỉ từ 1 đến ${MAX_CREDITS}.`;
  }
  if (school === null) errors.school = "Chọn trường.";
  return errors;
}

/** Slug mới từ mã môn. Đã có môn dùng thì thêm tên trường, rồi thêm số. */
function createSlug(
  code: string,
  school: School,
  courses: readonly Course[],
): string {
  const used = new Set(courses.map(({ slug }) => slug));
  const base = code.toLowerCase().replaceAll(".", "-");
  let slug = base;
  for (let count = 1; used.has(slug); count += 1) {
    slug = `${base}-${school.toLowerCase()}${count === 1 ? "" : `-${count}`}`;
  }
  return slug;
}

/** Gọi khi biểu mẫu đã hợp lệ. Đổi mã không đổi slug, để liên kết cũ vẫn mở. */
export function toCourse(
  { code, name, aliases, credits, school }: CourseDraft & { school: School },
  courses: readonly Course[],
  edited: Course | null,
): Course {
  const key = toCodeKey(code);
  return {
    slug: edited?.slug ?? createSlug(key, school, courses),
    code: key,
    name: name.trim(),
    credits: Number(credits),
    semesters: edited?.semesters ?? [],
    school,
    aliases: parseAliases(aliases),
  };
}
