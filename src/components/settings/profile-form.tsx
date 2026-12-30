"use client";

import { useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import {
  CohortField,
  FacultyField,
  NicknameField,
  SchoolField,
} from "@/components/account/profile-fields";
import { toStatus } from "@/components/to-status";
import {
  getProfileErrors,
  toProfile,
  type ProfileDraft,
  type SetupField,
} from "@/lib/profile";
import { useErrorToast } from "@/components/use-error-toast";
import { useAccountActions } from "@/lib/session/account-actions";
import type { User } from "@/lib/types";

/** Thứ tự các ô trên trang, để đưa focus tới ô lỗi đầu tiên. */
const fieldOrder: readonly SetupField[] = [
  "nickname",
  "school",
  "faculty",
  "cohort",
];

const toFieldId = (name: SetupField) => `profile-${name}`;

export function ProfileForm({ user }: { user: User }) {
  const [draft, setDraft] = useState<ProfileDraft>({
    nickname: user.nickname,
    school: user.school,
    cohort: user.cohort,
    faculty: user.faculty,
    showOnLeaderboard: user.showOnLeaderboard,
  });
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { saveProfile } = useAccountActions(user);
  const showToast = useToast();
  const showError = useErrorToast();
  const errors = getProfileErrors(draft);

  const getFieldProps = (name: SetupField) => ({
    id: toFieldId(name),
    draft,
    onChange: setDraft,
    status: hasSubmitted ? toStatus(errors[name]) : undefined,
  });

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (isSaving) return;
    const profile = toProfile(draft);
    if (profile !== null) {
      // Công tắc bảng xếp hạng lưu riêng, nên không gửi ở đây.
      const { nickname, school, cohort, faculty } = profile;
      setIsSaving(true);
      try {
        await saveProfile({ nickname, school, cohort, faculty });
        setDraft(profile);
        setHasSubmitted(false);
        showToast({ body: "Đã lưu hồ sơ" });
      } catch (error) {
        showError(error);
      } finally {
        setIsSaving(false);
      }
      return;
    }
    // Lỗi phải có trên trang trước khi focus tới, để được đọc cùng tên ô.
    flushSync(() => setHasSubmitted(true));
    const firstError = fieldOrder.find((name) => errors[name] !== undefined);
    if (firstError !== undefined) {
      document.getElementById(toFieldId(firstError))?.focus();
    }
  };

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="settings-form"
    >
      <NicknameField
        {...getFieldProps("nickname")}
        unlockAt={user.nicknameUnlockAt}
      />
      <div className="setup-pair">
        <SchoolField {...getFieldProps("school")} />
        <FacultyField {...getFieldProps("faculty")} />
      </div>
      <CohortField {...getFieldProps("cohort")} />
      <Button
        type="submit"
        variant="primary"
        size="lg"
        label="Lưu hồ sơ"
        isLoading={isSaving}
        className="justify-self-start max-sm:w-full"
      />
    </form>
  );
}
