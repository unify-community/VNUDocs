"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { Selector } from "@astryxdesign/core/Selector";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { focusField } from "@/components/focus-field";
import { schoolOptions } from "@/components/school-options";
import { DialogActions } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import {
  courseFields,
  getCourseErrors,
  toCourse,
  type CourseDraft,
} from "@/lib/admin-forms";
import { schools } from "@/lib/labels";
import type { Course } from "@/lib/types";

const toDraft = (course: Course | null): CourseDraft => ({
  code: course?.code ?? "",
  name: course?.name ?? "",
  aliases: course?.aliases.join(", ") ?? "",
  credits: course === null ? "" : String(course.credits),
  school: course?.school ?? null,
});

export function CourseForm({
  course,
  courses,
  canChangeSchool,
  isPending,
  onSave,
  onCancel,
}: {
  /** false khi máy chủ không đổi được trường của môn đã có. */
  canChangeSchool: boolean;
  isPending: boolean;
  /** null khi thêm môn mới. */
  course: Course | null;
  courses: readonly Course[];
  onSave: (course: Course) => void;
  onCancel: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() => toDraft(course));
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const errors = getCourseErrors(draft, courses, course?.slug ?? null);
  const shown = hasSubmitted ? errors : {};
  const change = (next: Partial<CourseDraft>) =>
    setDraft({ ...draft, ...next });

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const firstError = courseFields.find((field) => errors[field]);
    const { school } = draft;
    if (firstError !== undefined) {
      focusField(formRef.current, firstError, () => setHasSubmitted(true));
    } else if (school !== null) {
      onSave(toCourse({ ...draft, school }, courses, course));
    }
  };

  return (
    <form ref={formRef} noValidate onSubmit={submit}>
      <VStack gap={5}>
        <div data-field="code">
          <TextInput
            aria-required
            label="Mã môn"
            description={
              course === null
                ? undefined
                : "Đổi mã thì địa chỉ trang môn vẫn giữ như cũ."
            }
            size="lg"
            width="100%"
            autoComplete="off"
            autoCapitalize="characters"
            value={draft.code}
            onChange={(code) => change({ code })}
            status={toStatus(shown.code)}
          />
        </div>
        <div data-field="name">
          <TextInput
            aria-required
            label="Tên môn"
            size="lg"
            width="100%"
            autoComplete="off"
            value={draft.name}
            onChange={(name) => change({ name })}
            status={toStatus(shown.name)}
          />
        </div>
        <div data-field="aliases">
          <TextInput
            label="Tên tắt"
            description="Cách nhau bằng dấu phẩy. Không bắt buộc."
            size="lg"
            width="100%"
            autoComplete="off"
            value={draft.aliases}
            onChange={(aliases) => change({ aliases })}
            status={toStatus(shown.aliases)}
          />
        </div>
        <div className="course-form-pair">
          <div data-field="credits">
            <TextInput
              aria-required
              label="Tín chỉ"
              size="lg"
              width="100%"
              inputMode="numeric"
              autoComplete="off"
              value={draft.credits}
              onChange={(credits) => change({ credits })}
              status={toStatus(shown.credits)}
            />
          </div>
          <div data-field="school">
            <Selector
              aria-required
              label="Trường"
              placeholder="Chọn trường"
              size="lg"
              width="100%"
              options={schoolOptions.filter(({ value }) => value !== "VNU")}
              isDisabled={course !== null && !canChangeSchool}
              disabledMessage="Môn đã có thì chưa đổi được trường."
              value={draft.school ?? undefined}
              onChange={(value) =>
                change({
                  school: schools.find((school) => school === value) ?? null,
                })
              }
              status={toStatus(shown.school)}
            />
          </div>
        </div>
        <DialogActions
          type="submit"
          isPending={isPending}
          variant="primary"
          confirmLabel={course === null ? "Thêm môn học" : "Lưu môn học"}
          cancelLabel="Hủy"
          onCancel={onCancel}
        />
      </VStack>
    </form>
  );
}
