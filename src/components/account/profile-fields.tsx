import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { schoolOptions } from "@/components/school-options";
import type { toStatus } from "@/components/to-status";
import { formatDateTime } from "@/lib/format";
import { schools } from "@/lib/labels";
import type { IsoDateTime } from "@/lib/types";
import { getFaculties } from "@/lib/faculties";
import {
  NICKNAME_COOLDOWN_DAYS,
  changeSchool,
  hasStudentId,
  type ProfileDraft,
} from "@/lib/profile";

export const emptyDraft: ProfileDraft = {
  school: null,
  faculty: "",
  cohort: "",
  nickname: "",
  showOnLeaderboard: false,
};

/** Các ô hồ sơ dùng chung cho thiết lập lần đầu và Cài đặt. */
interface ProfileFieldProps {
  id: string;
  draft: ProfileDraft;
  onChange: (draft: ProfileDraft) => void;
  status: ReturnType<typeof toStatus>;
}

export function SchoolField({
  id,
  draft,
  onChange,
  status,
  description,
}: ProfileFieldProps & { description?: string }) {
  return (
    <Selector
      aria-required
      id={id}
      label="Trường"
      description={description}
      placeholder="Chọn trường của bạn"
      size="lg"
      width="100%"
      presentation="adaptive"
      options={schoolOptions.filter(({ value }) => value !== "VNU")}
      value={draft.school ?? undefined}
      onChange={(value) =>
        onChange(
          changeSchool(
            draft,
            schools.find((school) => school === value) ?? null,
          ),
        )
      }
      status={status}
    />
  );
}

/** Danh sách khoa đi theo trường. "Đơn vị khác" không có danh sách thì tự ghi. */
export function FacultyField({
  id,
  draft,
  onChange,
  status,
}: ProfileFieldProps) {
  const { school, faculty } = draft;
  const faculties = school === null ? [] : getFaculties(school);
  if (faculties !== null) {
    return (
      <Selector
        // Đổi trường thì danh sách mở lại từ đầu.
        key={school}
        aria-required
        id={id}
        label="Khoa"
        placeholder={
          school === null ? "Chọn trường trước" : "Chọn khoa của bạn"
        }
        size="lg"
        width="100%"
        presentation="adaptive"
        isDisabled={school === null}
        disabledMessage="Chọn trường trước để thấy các khoa của trường đó."
        options={[...faculties]}
        // Khoa tự ghi từ trước không có trong danh sách thì mời chọn lại.
        value={faculties.includes(faculty) ? faculty : undefined}
        onChange={(value) => onChange({ ...draft, faculty: value ?? "" })}
        // Chưa có trường thì ô này đang khóa, lời nhắc ở ô Trường là đủ.
        status={school === null ? undefined : status}
      />
    );
  }
  return (
    <TextInput
      aria-required
      id={id}
      label="Khoa"
      size="lg"
      value={faculty}
      onChange={(value) => onChange({ ...draft, faculty: value })}
      status={status}
    />
  );
}

export function CohortField({
  id,
  draft,
  onChange,
  status,
}: ProfileFieldProps) {
  return (
    <TextInput
      aria-required
      id={id}
      label="Khóa"
      size="lg"
      value={draft.cohort}
      onChange={(cohort) => onChange({ ...draft, cohort })}
      placeholder="K68"
      autoCapitalize="characters"
      hasAutoCorrect={false}
      status={status}
    />
  );
}

export function NicknameField({
  id,
  draft,
  onChange,
  status,
  unlockAt = null,
}: ProfileFieldProps & {
  /** Vừa đổi nickname thì khóa ô này tới lúc đó. */
  unlockAt?: IsoDateTime | null;
}) {
  const warning = hasStudentId(draft.nickname)
    ? {
        type: "warning" as const,
        message:
          "Nickname này giống mã sinh viên. Mọi người có thể tìm ra bạn từ mã đó.",
      }
    : undefined;
  return (
    <TextInput
      aria-required
      id={id}
      label="Nickname"
      description={
        unlockAt === null
          ? `Tên này hiện công khai. Đừng dùng họ tên thật hay mã sinh viên. Từ 3 đến 24 ký tự, đổi được ${NICKNAME_COOLDOWN_DAYS} ngày một lần.`
          : `Bạn vừa đổi nickname. Đổi lại được từ ${formatDateTime(unlockAt)}.`
      }
      isDisabled={unlockAt !== null}
      size="lg"
      value={draft.nickname}
      onChange={(nickname) => onChange({ ...draft, nickname })}
      autoComplete="off"
      autoCapitalize="none"
      hasAutoCorrect={false}
      hasSpellCheck={false}
      status={status ?? warning}
    />
  );
}
