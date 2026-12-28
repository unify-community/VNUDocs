import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { SchoolBadge } from "@/components/school-badge";
import type { toStatus } from "@/components/to-status";
import { schoolLabels } from "@/lib/labels";
import { hasStudentId, type ProfileDraft } from "@/lib/profile";
import type { School } from "@/lib/types";

const schools = Object.keys(schoolLabels) as School[];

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
      options={schools.map((school) => ({
        value: school,
        label: schoolLabels[school],
        icon: <SchoolBadge school={school} size={22} isDecorative />,
      }))}
      value={draft.school ?? undefined}
      onChange={(value) =>
        onChange({
          ...draft,
          school: schools.find((school) => school === value) ?? null,
        })
      }
      status={status}
    />
  );
}

export function FacultyField({
  id,
  draft,
  onChange,
  status,
}: ProfileFieldProps) {
  return (
    <TextInput
      aria-required
      id={id}
      label="Khoa"
      size="lg"
      value={draft.faculty}
      onChange={(faculty) => onChange({ ...draft, faculty })}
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
}: ProfileFieldProps) {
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
      description="Tên này hiện công khai. Đừng dùng họ tên thật hay mã sinh viên. Từ 3 đến 24 ký tự."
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
