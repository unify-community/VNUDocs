"use client";

import { useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { toStatus } from "@/components/to-status";
import {
  getConsentErrors,
  getProfileErrors,
  toProfile,
  type Consents,
  type Profile,
  type ProfileDraft,
  type SetupField,
} from "@/lib/profile";
import {
  CohortField,
  emptyDraft,
  FacultyField,
  NicknameField,
  SchoolField,
} from "./profile-fields";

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

const focusField = (name: FieldName) =>
  document.getElementById(toFieldId(name))?.focus();

interface SetupFormProps {
  /** null khi chỉ xác nhận lại điều khoản, không hỏi lại hồ sơ. */
  draft: ProfileDraft | null;
  onDraftChange: (draft: ProfileDraft) => void;
  /** Hồ sơ là null khi chỉ xác nhận lại điều khoản. */
  onSubmit: (profile: Profile | null) => void;
  isSending: boolean;
  /** Vì sao lần gửi vừa rồi chưa xong, chuỗi rỗng khi không có lỗi. */
  problem: string;
  onSignOut: () => void;
}

export function SetupForm({
  draft,
  onDraftChange,
  onSubmit,
  isSending,
  problem,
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

  const getFieldProps = (name: SetupField) => ({
    id: toFieldId(name),
    draft: draft ?? emptyDraft,
    onChange: onDraftChange,
    status: getStatus(name),
  });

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
        <>
          <SchoolField
            {...getFieldProps("school")}
            description="Chỉ dùng cho hồ sơ và bảng xếp hạng. Bạn vẫn xem được tài liệu của mọi trường."
          />
          <div className="setup-pair">
            <FacultyField {...getFieldProps("faculty")} />
            <CohortField {...getFieldProps("cohort")} />
          </div>
          <NicknameField {...getFieldProps("nickname")} />
        </>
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
            label="Hiển thị danh tính công khai"
            description="Khi bật, nickname, ảnh và trường hiện trên tài liệu và bảng xếp hạng cùng điểm của bạn. Khi tắt, bạn vẫn tích lũy điểm."
            value={draft.showOnLeaderboard}
            onChange={(showOnLeaderboard) =>
              onDraftChange({ ...draft, showOnLeaderboard })
            }
          />
        </div>
      )}

      <p role="alert" className="empty:hidden">
        {problem}
      </p>
      <HStack gap={2} wrap="wrap">
        <Button
          type="submit"
          isLoading={isSending}
          variant="primary"
          size="lg"
          label={draft === null ? "Đồng ý và tiếp tục" : "Vào VNUDocs"}
          className="h-13.5 px-7.5 text-lg max-sm:w-full"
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
