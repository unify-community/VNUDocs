"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { schoolOptions } from "@/components/school-options";
import { formatDate } from "@/lib/format";
import { schoolLabels, schools } from "@/lib/labels";
import type { School } from "@/lib/types";
import type { RequestedCourse } from "@/lib/admin-api";
import { useRequestedCourses } from "./admin-data";
import { AdminHeader } from "./admin-frame";
import { ListLoading } from "./list-loading";

const ALL = "all";

export function AdminRequests({
  counts,
}: {
  /** Số tài liệu đã đăng theo môn, null ở chế độ mẫu. */
  counts: Readonly<Record<string, number>> | null;
}) {
  const requested = useRequestedCourses(counts);
  return (
    <>
      <AdminHeader title="Môn đang thiếu tài liệu" />
      {requested.status === "ready" ? (
        <RequestList courses={requested.value} />
      ) : (
        <ListLoading
          error={requested.status === "failed" ? requested.error : null}
          onRetry={
            requested.status === "failed" ? requested.retry : () => undefined
          }
        />
      )}
    </>
  );
}

function RequestList({ courses }: { courses: readonly RequestedCourse[] }) {
  const [school, setSchool] = useState<School | typeof ALL>(ALL);
  const shown = courses
    .filter((course) => school === ALL || course.school === school)
    .toSorted((a, b) => b.requestCount - a.requestCount);
  const highest = shown[0]?.requestCount ?? 1;

  return (
    <>
      <div className="admin-tools">
        <Selector
          label="Trường"
          isLabelHidden
          size="lg"
          options={[{ value: ALL, label: "Mọi trường" }, ...schoolOptions]}
          value={school}
          onChange={(value) =>
            setSchool(schools.find((item) => item === value) ?? ALL)
          }
        />
      </div>
      <div className="admin-card">
        {shown.length === 0 ? (
          <EmptyState
            headingLevel={2}
            title="Chưa có ai yêu cầu"
            description={
              school === ALL
                ? "Khi có người bấm yêu cầu ở một môn chưa có tài liệu, môn đó hiện ở đây."
                : "Trường này chưa có môn nào được yêu cầu."
            }
          />
        ) : (
          <ol className="admin-rows long-list">
            {shown.map(({ requestCount, lastRequestedAt, ...course }) => (
              <li key={course.slug} className="admin-row request-row">
                <div className="min-w-0">
                  <Text as="p" display="block" weight="semibold">
                    {course.name}
                  </Text>
                  <Text as="p" display="block" color="secondary">
                    <span className="course-note">
                      <span>{course.code}</span>
                      <span>{schoolLabels[course.school]}</span>
                    </span>
                  </Text>
                </div>
                <div className="request-count">
                  <progress
                    aria-hidden
                    max={highest}
                    value={requestCount}
                    className="request-bar"
                  />
                  <span>{requestCount} người</span>
                </div>
                {lastRequestedAt !== null && (
                  <Text color="secondary">
                    Gần nhất {formatDate(lastRequestedAt)}
                  </Text>
                )}
                <Button
                  size="lg"
                  label="Mở trang môn"
                  aria-label={`Mở trang môn ${course.name}`}
                  href={`/courses/${course.slug}`}
                />
              </li>
            ))}
          </ol>
        )}
      </div>
    </>
  );
}
