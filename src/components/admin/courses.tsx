"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { schoolLabels } from "@/lib/labels";
import { normalizeText, searchCourses } from "@/lib/search";
import type { Course } from "@/lib/types";
import { useCourseList } from "./admin-data";
import type { CourseSource } from "./admin-types";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { CourseForm } from "./course-form";
import { useAdminTask } from "./use-admin-task";

const FIRST_COUNT = 12;

export function AdminCourses({ source }: { source: CourseSource }) {
  const { courses, counts, save, canChangeSchool } = useCourseList(source);
  const { isBusy, run } = useAdminTask();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [showsAll, setShowsAll] = useState(false);
  const bodyRef = useRef<HTMLTableSectionElement>(null);
  const dialog = useDialogTarget<{ course: Course | null }>();
  const showToast = useToast();

  const hasQuery = normalizeText(query) !== "";
  const found = hasQuery ? searchCourses(courses, query) : courses;
  const shown = showsAll ? found : found.slice(0, FIRST_COUNT);
  const hasManySchools = new Set(courses.map(({ school }) => school)).size > 1;

  const showAll = () => {
    flushSync(() => setShowsAll(true));
    // Nút vừa biến mất, nên đưa focus tới môn mới hiện đầu tiên.
    bodyRef.current?.children[FIRST_COUNT]?.querySelector("button")?.focus();
  };

  return (
    <>
      <AdminHeader title="Môn học" />
      <div className="admin-tools">
        <div className="admin-search">
          <TextInput
            type="search"
            label="Tìm tên, mã hoặc tên tắt"
            isLabelHidden
            placeholder="Tìm tên, mã hoặc tên tắt"
            startIcon="search"
            size="lg"
            hasClear
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(value) => {
              setQuery(value);
              setShowsAll(false);
            }}
            width="100%"
          />
        </div>
        <Button
          variant="primary"
          size="lg"
          label="Thêm môn học"
          aria-haspopup="dialog"
          onClick={() => dialog.open({ course: null })}
        />
      </div>
      <VisuallyHidden role="status">{found.length} môn học</VisuallyHidden>
      <div className="admin-card">
        {shown.length === 0 ? (
          <EmptyState
            headingLevel={2}
            title="Không có môn nào khớp"
            description="Thử tên khác, hoặc thêm môn này."
            actions={
              <Button
                size="lg"
                label="Xem tất cả môn học"
                onClick={() => setQuery("")}
              />
            }
          />
        ) : (
          <div className={showsAll ? "long-list" : undefined}>
            <table className="admin-table course-table">
              <thead>
                <tr>
                  <th scope="col">Mã</th>
                  <th scope="col">Tên môn</th>
                  <th scope="col">Tín chỉ</th>
                  <th scope="col">Tài liệu</th>
                  <th scope="col">
                    <VisuallyHidden>Sửa</VisuallyHidden>
                  </th>
                </tr>
              </thead>
              <tbody ref={bodyRef}>
                {shown.map((course) => (
                  <tr key={course.slug}>
                    <td className="course-code">{course.code}</td>
                    <th scope="row" className="course-name">
                      {course.name}
                      {(hasManySchools || course.aliases.length > 0) && (
                        <span className="course-note">
                          {hasManySchools && (
                            <span>{schoolLabels[course.school]}</span>
                          )}
                          {course.aliases.length > 0 && (
                            <span>Tên tắt: {course.aliases.join(", ")}</span>
                          )}
                        </span>
                      )}
                    </th>
                    <td data-label="Tín chỉ">{course.credits}</td>
                    <td
                      data-label="Tài liệu"
                      data-empty={!counts[course.slug] || undefined}
                    >
                      {counts[course.slug] ?? 0}
                    </td>
                    <td className="course-edit">
                      <Button
                        size="lg"
                        label="Sửa"
                        aria-label={`Sửa môn ${course.name}`}
                        aria-haspopup="dialog"
                        onClick={() => dialog.open({ course })}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {shown.length < found.length && (
          <Button
            size="lg"
            label={`Xem tất cả ${found.length} môn`}
            onClick={showAll}
            className="admin-more"
          />
        )}
      </div>
      <AdminDialog
        title={dialog.target?.course === null ? "Thêm môn học" : "Sửa môn học"}
        isOpen={dialog.isOpen}
        onClose={dialog.close}
      >
        {dialog.target !== null && (
          <CourseForm
            key={dialog.attempt}
            course={dialog.target.course}
            courses={courses}
            canChangeSchool={canChangeSchool}
            isPending={isBusy}
            onCancel={dialog.close}
            onSave={async (course) => {
              const isNew = dialog.target?.course === null;
              const isDone = await run(
                () => save(course, isNew),
                router.refresh,
              );
              if (!isDone) return;
              dialog.close();
              showToast({
                body: `${isNew ? "Đã thêm" : "Đã lưu"} môn ${course.name}`,
              });
            }}
          />
        )}
      </AdminDialog>
    </>
  );
}
