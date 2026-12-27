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
import { saveProfile } from "@/lib/session/account-setup";
import type { User } from "@/lib/types";

/** Thứ tự các ô trên trang, để đưa focus tới ô lỗi đầu tiên. */
const fieldOrder: readonly SetupField[] = [
  "nickname",
  "school",
  "cohort",
  "faculty",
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
  const showToast = useToast();
  const errors = getProfileErrors(draft);

  const getFieldProps = (name: SetupField) => ({
    id: toFieldId(name),
    draft,
    onChange: setDraft,
    status: hasSubmitted ? toStatus(errors[name]) : undefined,
  });

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    // Công tắc bảng xếp hạng lưu riêng, nên lấy giá trị mới nhất.
    const { showOnLeaderboard } = user;
    const profile = toProfile({ ...draft, showOnLeaderboard });
    if (profile !== null) {
      saveProfile(user.id, profile);
      setDraft(profile);
      setHasSubmitted(false);
      showToast({ body: "Đã lưu hồ sơ" });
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
    <form noValidate onSubmit={handleSubmit} className="settings-form">
      <NicknameField {...getFieldProps("nickname")} />
      <div className="setup-pair">
        <SchoolField {...getFieldProps("school")} />
        <CohortField {...getFieldProps("cohort")} />
      </div>
      <FacultyField {...getFieldProps("faculty")} />
      <Button
        type="submit"
        variant="primary"
        size="lg"
        label="Lưu hồ sơ"
        className="justify-self-start"
      />
    </form>
  );
}
