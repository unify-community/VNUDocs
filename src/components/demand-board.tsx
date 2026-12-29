"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { useSession } from "@/lib/session/session-provider";
import { schoolCodes, schoolNames } from "@/lib/labels";
import type { DemandCourse } from "@/lib/data";
import { useUpload } from "./site/upload-button";

function Contribute({ slug, name }: { slug: string; name: string }) {
  const { href, invite, openInvite } = useUpload(slug);
  return (
    <>
      <Button
        label="Đóng góp"
        aria-label={`Đóng góp cho ${name}`}
        size="sm"
        variant="secondary"
        {...(href
          ? { href }
          : { onClick: openInvite, "aria-haspopup": "dialog" as const })}
      />
      {invite}
    </>
  );
}

function Ranking({
  items,
  compact,
}: {
  items: DemandCourse[];
  compact: boolean;
}) {
  return (
    <ol className="divide-y divide-current/10">
      {items.map(({ slug, name, school, count, code }, i) => (
        <li key={slug} className="flex items-center gap-3 py-3">
          <strong className="tabular-nums opacity-60">{i + 1}</strong>
          <Link
            href={`/courses/${slug}`}
            className="min-w-0 flex-1 break-words hover:underline"
          >
            <strong>{name}</strong>
            <Text display="block" type="supporting" color="secondary">
              {schoolCodes[school]} · {code}
            </Text>
          </Link>
          <Text weight="semibold" className="whitespace-nowrap tabular-nums">
            {count} người
          </Text>
          {!compact && <Contribute slug={slug} name={name} />}
        </li>
      ))}
    </ol>
  );
}

export function DemandBoard({
  rows,
  compact = false,
}: {
  rows: DemandCourse[];
  compact?: boolean;
}) {
  const { user } = useSession();
  const [selection, select] = useState<string>();
  const [expanded, expand] = useState(false);
  const schools = [...new Set(rows.map((row) => row.school))];
  if (!rows.length) return null;
  const preferred =
    compact && user && schools.includes(user.school) ? user.school : "all";
  const school =
    (selection && schools.some((s) => s === selection)) || selection === "all"
      ? selection
      : preferred;
  const groups = schools.filter((s) => school === "all" || s === school);
  const visible = expanded ? groups : groups.slice(0, 3);
  const items = rows.filter((row) => school === "all" || row.school === school);
  return (
    <section
      id="mon-dang-can"
      aria-labelledby="demand-heading"
      className="scroll-mt-28 px-4 py-8 sm:px-8"
    >
      <article
        className={
          compact
            ? "glass glass-dense mx-auto max-w-2xl rounded-3xl p-5 sm:p-7"
            : "home-container"
        }
      >
        <header className="home-header mb-4">
          <section>
            <Heading id="demand-heading" level={2}>
              Môn đang cần tài liệu
            </Heading>
            <Text as="p" color="secondary" className="mt-1">
              Từ 10 người yêu cầu trong 30 ngày qua
            </Text>
          </section>
          <Selector
            label="Lọc theo trường"
            isLabelHidden
            value={school}
            options={[
              {
                value: "all",
                label: compact ? "Toàn ĐHQGHN" : "Tất cả trường",
              },
              ...schools.map((s) => ({
                value: s,
                label: s === "VNU" ? "VNU · Môn chung" : schoolCodes[s],
              })),
            ]}
            onChange={(v) => {
              select(v ?? "all");
              expand(false);
            }}
          />
        </header>
        {compact ? (
          <>
            <Ranking items={items.slice(0, 5)} compact />
            <Link
              href="/new-documents#mon-dang-can"
              className="mt-3 block text-center font-semibold hover:underline"
            >
              Xem tất cả →
            </Link>
          </>
        ) : (
          <>
            <section
              className={
                visible.length === 1
                  ? "mx-auto max-w-3xl"
                  : "grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
              }
            >
              {visible.map((s) => {
                const courses = items.filter((row) => row.school === s);
                return (
                  <article
                    className="glass glass-dense grid min-w-0 gap-2 rounded-3xl p-4 md:row-span-2 md:grid-rows-subgrid"
                    key={s}
                  >
                    <header>
                      <section className="flex items-center justify-between gap-2">
                        <Heading level={3} id={`demand-${s}`}>
                          {schoolCodes[s]}
                        </Heading>
                        <Text type="supporting" weight="semibold">
                          {courses.length} môn
                        </Text>
                      </section>
                      <Text type="supporting" color="secondary">
                        {schoolNames[s]}
                      </Text>
                    </header>
                    <section
                      aria-labelledby={`demand-${s}`}
                      className={
                        visible.length > 1
                          ? "min-w-0 md:max-h-96 md:overflow-y-auto md:pr-2"
                          : "min-w-0"
                      }
                    >
                      <Ranking items={courses} compact={false} />
                    </section>
                  </article>
                );
              })}
            </section>
            {groups.length > 3 && (
              <footer className="mt-5 flex justify-center">
                <Button
                  variant="secondary"
                  label={expanded ? "Thu gọn" : "Xem thêm trường"}
                  onClick={() => expand(!expanded)}
                />
              </footer>
            )}
          </>
        )}
      </article>
    </section>
  );
}
