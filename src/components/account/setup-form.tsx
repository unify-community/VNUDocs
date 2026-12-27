"use client";

import { useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { SchoolBadge } from "@/components/school-badge";
import { schoolLabels } from "@/lib/labels";
import {
  getConsentErrors,
  getProfileErrors,
  hasStudentId,
  toProfile,
  type Consents,
  type Profile,
  type ProfileDraft,
} from "@/lib/profile";
import type { School } from "@/lib/types";

const schools = Object.keys(schoolLabels) as School[];
/** Thứ tự các ô trên trang, để đưa focus tới ô lỗi đầu tiên. */
const fieldOrder = [
  "school",
  "faculty",
  "cohort",
  "nickname",
  "terms",
  "privacy",
] as const;
type FieldName = (typeof fieldOrder)[number];

const toFieldId = (name: FieldName) => `setup-${name}`;

/** Nhóm trường là một khối chứa các nút chọn, còn lại chính là ô nhập. */
function focusField(name: FieldName) {
  const field = document.getElementById(toFieldId(name));
  const input = field?.matches("input") ? field : field?.querySelector("input");
  input?.focus();
}

const toStatus = (message: string | undefined) =>
  message === undefined ? undefined : { type: "error" as const, message };

interface SetupFormProps {
  /** null khi chỉ xác nhận lại điều khoản, không hỏi lại hồ sơ. */
  draft: ProfileDraft | null;
  onDraftChange: (draft: ProfileDraft) => void;
  /** Hồ sơ là null khi chỉ xác nhận lại điều khoản. */
  onSubmit: (profile: Profile | null) => void;
  onSignOut: () => void;
}

export function SetupForm({
  draft,
  onDraftChange,
  onSubmit,
  onSignOut,
}: SetupFormProps) {
  const [consents, setConsents] = useState<Consents>({
    terms: false,
    privacy: false,
  });
  // Chỉ báo lỗi sau lần gửi đầu tiên, từ đó lỗi đổi theo từng lần sửa.
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const errors: Partial<Record<FieldName, string>> = {
    ...(draft && getProfileErrors(draft)),
    ...getConsentErrors(consents),
  };
  const getStatus = (name: FieldName) =>
    hasSubmitted ? toStatus(errors[name]) : undefined;

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    const firstError = fieldOrder.find((name) => errors[name] !== undefined);
    if (firstError === undefined) {
      onSubmit(draft && toProfile(draft));
      return;
    }
    // Lỗi phải có trên trang trước khi focus tới, để được đọc cùng tên ô.
    flushSync(() => setHasSubmitted(true));
    focusField(firstError);
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="account-card setup-form"
    >
      {draft !== null && (
        <ProfileFields
          draft={draft}
          onChange={onDraftChange}
          getStatus={getStatus}
        />
      )}

      <div
        role="group"
        aria-labelledby="setup-consents"
        className={`setup-consents ${draft === null ? "" : "account-divider"}`}
      >
        <Heading level={2} id="setup-consents" className="text-base">
          Cần bạn đồng ý
        </Heading>
        <div>
          <CheckboxInput
            aria-required
            id={toFieldId("terms")}
            label="Tôi đủ 16 tuổi và đồng ý với Điều khoản sử dụng"
            value={consents.terms}
            onChange={(terms) => setConsents({ ...consents, terms })}
            status={getStatus("terms")}
          />
          <Link
            href="/terms"
            target="_blank"
            weight="semibold"
            hasUnderline
            className="setup-read"
          >
            Đọc Điều khoản sử dụng
          </Link>
        </div>
        <div>
          <CheckboxInput
            aria-required
            id={toFieldId("privacy")}
            label="Tôi đồng ý cho xử lý dữ liệu cá nhân"
            value={consents.privacy}
            onChange={(privacy) => setConsents({ ...consents, privacy })}
            status={getStatus("privacy")}
          />
          <Link
            href="/privacy"
            target="_blank"
            weight="semibold"
            hasUnderline
            className="setup-read"
          >
            Đọc Chính sách bảo mật
          </Link>
        </div>
      </div>

      {draft !== null && (
        <div className="setup-optional">
          <CheckboxInput
            label="Hiện tôi trên bảng xếp hạng"
            description="Không bắt buộc. Mọi người sẽ thấy nickname, trường và điểm của bạn."
            value={draft.showOnLeaderboard}
            onChange={(showOnLeaderboard) =>
              onDraftChange({ ...draft, showOnLeaderboard })
            }
          />
        </div>
      )}

      <HStack gap={2} wrap="wrap">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          label={draft === null ? "Đồng ý và tiếp tục" : "Vào VNUDocs"}
          className="h-13.5 px-7.5 text-lg"
        />
        <Button
          variant="ghost"
          size="lg"
          label="Đăng xuất"
          onClick={onSignOut}
          className="h-13.5"
        />
      </HStack>
    </form>
  );
}

function ProfileFields({
  draft,
  onChange,
  getStatus,
}: {
  draft: ProfileDraft;
  onChange: (draft: ProfileDraft) => void;
  getStatus: (name: FieldName) => ReturnType<typeof toStatus>;
}) {
  const nicknameWarning = hasStudentId(draft.nickname)
    ? {
        type: "warning" as const,
        message:
          "Nickname này giống mã sinh viên. Mọi người có thể tìm ra bạn từ mã đó.",
      }
    : undefined;

  return (
    <>
      <RadioList
        id={toFieldId("school")}
        label="Trường"
        description="Chỉ dùng cho hồ sơ và bảng xếp hạng. Bạn vẫn xem được tài liệu của mọi trường."
        value={draft.school ?? ""}
        onChange={(value) =>
          onChange({
            ...draft,
            school: schools.find((school) => school === value) ?? null,
          })
        }
        status={getStatus("school")}
        controlClassName="school-options"
      >
        {schools.map((school) => (
          <RadioListItem
            key={school}
            value={school}
            label={schoolLabels[school]}
            startContent={
              <SchoolBadge school={school} size={40} isDecorative />
            }
            className="school-option"
          />
        ))}
      </RadioList>

      <div className="setup-pair">
        <TextInput
          aria-required
          id={toFieldId("faculty")}
          label="Khoa"
          size="lg"
          value={draft.faculty}
          onChange={(faculty) => onChange({ ...draft, faculty })}
          status={getStatus("faculty")}
        />
        <TextInput
          aria-required
          id={toFieldId("cohort")}
          label="Khóa"
          size="lg"
          value={draft.cohort}
          onChange={(cohort) => onChange({ ...draft, cohort })}
          placeholder="K68"
          status={getStatus("cohort")}
        />
      </div>

      <TextInput
        aria-required
        id={toFieldId("nickname")}
        label="Nickname"
        description="Tên này hiện công khai. Đừng dùng họ tên thật hay mã sinh viên. Từ 3 đến 24 ký tự."
        size="lg"
        value={draft.nickname}
        onChange={(nickname) => onChange({ ...draft, nickname })}
        autoComplete="off"
        autoCapitalize="none"
        hasAutoCorrect={false}
        hasSpellCheck={false}
        status={getStatus("nickname") ?? nicknameWarning}
      />
    </>
  );
}
