"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { formatDate } from "@/lib/format";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";
import { useAdminData } from "./admin-data";
import { AdminHeader } from "./admin-frame";

const ALL = "all";
const schools = Object.keys(schoolLabels) as School[];

export function AdminRequests() {
  const { missingCourses } = useAdminData();
  const [school, setSchool] = useState<School | typeof ALL>(ALL);
  const shown = missingCourses
    .filter(({ course }) => school === ALL || course.school === school)
    .toSorted((a, b) => b.requestCount - a.requestCount);
  const highest = shown[0]?.requestCount ?? 1;

  return (
    <>
      <AdminHeader title="Môn đang thiếu tài liệu" />
      <div className="admin-tools">
        <Selector
          label="Trường"
          isLabelHidden
          size="lg"
          options={[
            { value: ALL, label: "Mọi trường" },
            ...schools.map((value) => ({ value, label: schoolLabels[value] })),
          ]}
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
          <ol className="admin-rows">
            {shown.map(({ course, requestCount, lastRequestedAt }) => (
              <li key={course.slug} className="admin-row request-row">
                <div className="min-w-0">
                  <Text as="p" display="block" weight="semibold">
                    {course.name}
                  </Text>
                  <Text as="p" display="block" color="secondary">
                    {course.code}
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
                <Text color="secondary">
                  Gần nhất {formatDate(lastRequestedAt)}
                </Text>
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
