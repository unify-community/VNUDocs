import { getFaculties, isFacultyOf } from "./faculties";
import type { User } from "./types";

/** Phần hồ sơ người dùng tự điền. */
export type Profile = Pick<
  User,
  "nickname" | "school" | "faculty" | "cohort" | "showOnLeaderboard"
>;

export interface ProfileDraft extends Omit<Profile, "school"> {
  /** null khi chưa chọn. */
  school: Profile["school"] | null;
}

export interface Consents {
  terms: boolean;
  privacy: boolean;
}

export type SetupField = "school" | "faculty" | "cohort" | "nickname";
export type SetupErrors<Field extends string> = Partial<Record<Field, string>>;

const NICKNAME_MIN = 3;
const NICKNAME_MAX = 24;

/** Nhận cả chữ có dấu, nên phải gộp dấu trước khi đếm. */
const cleanNickname = (nickname: string) => nickname.trim().normalize("NFC");

/** Người dùng gõ lại nickname để xác nhận xóa tài khoản. */
export const matchesNickname = (typed: string, nickname: string) =>
  cleanNickname(typed) === cleanNickname(nickname);

export function getNicknameError(value: string): string | undefined {
  const nickname = cleanNickname(value);
  const length = [...nickname].length;
  if (length === 0) return "Đặt một nickname.";
  if (!/^[\p{L}\p{N}._]+$/u.test(nickname)) {
    return "Nickname chỉ gồm chữ, số, dấu chấm và gạch dưới, không có khoảng trắng.";
  }
  if (length < NICKNAME_MIN) {
    return `Nickname cần ít nhất ${NICKNAME_MIN} ký tự.`;
  }
  if (length > NICKNAME_MAX) {
    return `Nickname dài tối đa ${NICKNAME_MAX} ký tự, đang có ${length}.`;
  }
}

/** Mã sinh viên có đúng 8 chữ số liền nhau. Chỉ cảnh báo, không chặn. */
export function hasStudentId(nickname: string): boolean {
  return /(?<!\d)\d{8}(?!\d)/.test(nickname);
}

/** Khớp với giới hạn của máy chủ. */
const STUDY_MAX = 100;

function getStudyError(value: string, missing: string): string | undefined {
  const { length } = value.trim();
  if (length === 0) return missing;
  if (length > STUDY_MAX) return `Viết tối đa ${STUDY_MAX} ký tự.`;
}

function getFacultyError(
  school: ProfileDraft["school"],
  faculty: string,
): string | undefined {
  if (school === null) return "Chọn trường trước, rồi chọn khoa.";
  if (getFaculties(school) === null) {
    return getStudyError(faculty, "Ghi khoa của bạn.");
  }
  return isFacultyOf(school, faculty.trim()) ? undefined : "Chọn khoa của bạn.";
}

/** Đổi trường thì bỏ khoa cũ, vì mỗi trường có danh sách khoa riêng. */
export const changeSchool = (
  draft: ProfileDraft,
  school: ProfileDraft["school"],
): ProfileDraft =>
  school === draft.school ? draft : { ...draft, school, faculty: "" };

export function getProfileErrors({
  school,
  faculty,
  cohort,
  nickname,
}: ProfileDraft): SetupErrors<SetupField> {
  return {
    school: school === null ? "Chọn trường của bạn." : undefined,
    faculty: getFacultyError(school, faculty),
    cohort: getStudyError(cohort, "Ghi khóa của bạn, ví dụ K68."),
    nickname: getNicknameError(nickname),
  };
}

export function getConsentErrors({
  terms,
  privacy,
}: Consents): SetupErrors<keyof Consents> {
  return {
    terms: terms
      ? undefined
      : "Cần xác nhận đủ 16 tuổi và đồng ý với Điều khoản sử dụng.",
    privacy: privacy
      ? undefined
      : "Cần đồng ý để VNUDocs lưu hồ sơ và tài khoản của bạn.",
  };
}

/** Hồ sơ để lưu, hoặc null khi còn lỗi. */
export function toProfile(draft: ProfileDraft): Profile | null {
  const { school } = draft;
  const hasError = Object.values(getProfileErrors(draft)).some(Boolean);
  if (school === null || hasError) return null;
  return {
    school,
    faculty: draft.faculty.trim(),
    cohort: draft.cohort.trim(),
    nickname: cleanNickname(draft.nickname),
    showOnLeaderboard: draft.showOnLeaderboard,
  };
}
