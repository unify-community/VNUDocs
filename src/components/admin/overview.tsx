"use client";

import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { buildQueue, getCaseUrgency } from "@/lib/admin-queue";
import { formatDate } from "@/lib/format";
import type { IsoDateTime } from "@/lib/types";
import { useAdminData } from "./admin-context";
import { AdminHeader } from "./admin-frame";
import type { AdminSummary } from "./admin-types";
import { ListLoading } from "./list-loading";

function getOldestText(dates: readonly IsoDateTime[]): string {
  const [oldest] = dates.toSorted((a, b) => Date.parse(a) - Date.parse(b));
  return oldest === undefined
    ? "Không còn việc nào"
    : `Lâu nhất từ ${formatDate(oldest)}`;
}

export function AdminOverview() {
  const { summary } = useAdminData();
  return (
    <>
      <AdminHeader title="Việc cần làm" />
      {summary.status === "ready" ? (
        <Summary {...summary.value} />
      ) : summary.status === "failed" ? (
        <ListLoading error={summary.error} onRetry={summary.retry} />
      ) : (
        <ListLoading error={null} onRetry={() => undefined} />
      )}
    </>
  );
}

function Summary({
  documentCount,
  reportCount,
  caseCount,
  documents,
  reports,
  cases,
}: AdminSummary) {
  const { now } = useAdminData();
  const titles = new Map(
    [...cases, ...reports].map((item) => [item.documentId, item.title]),
  );
  const tones = cases.map((item) => getCaseUrgency(item, now)?.tone);
  const count = (...names: (typeof tones)[number][]) =>
    tones.filter((tone) => names.includes(tone)).length;
  const overdueCount = count("overdue");
  const nearCount = count("urgent", "near");
  let caseText = "Không có hồ sơ gấp";
  if (caseCount === 0) caseText = "Không còn việc nào";
  else if (overdueCount > 0) caseText = `${overdueCount} hồ sơ quá hạn`;
  else if (nearCount > 0) caseText = `${nearCount} hồ sơ cần làm sớm`;

  const cards = [
    {
      tone: "sky",
      href: "/admin/moderation",
      label: "Tài liệu chờ duyệt",
      value: documentCount,
      detail: getOldestText(documents.map((item) => item.uploadedAt)),
    },
    {
      tone: "butter",
      href: "/admin/takedown?tab=reports",
      label: "Báo cáo mới",
      value: reportCount,
      detail: getOldestText(reports.map((item) => item.createdAt)),
    },
    {
      tone: "mulberry",
      href: "/admin/takedown",
      label: "Yêu cầu gỡ bỏ đang mở",
      value: caseCount,
      detail: caseText,
    },
  ];
  const queue = buildQueue(
    {
      documents,
      cases,
      reports,
      getTitle: (id) => titles.get(id) ?? "Tài liệu đã bị xóa",
    },
    now,
  );

  return (
    <>
      <ul className="admin-stats">
        {cards.map(({ tone, href, label, value, detail }) => (
          <li key={href}>
            <Link
              href={href}
              type="inherit"
              color="inherit"
              data-tone={tone}
              className="admin-stat"
            >
              <span className="admin-stat-content">
                <span>{label}</span>
                <span className="admin-stat-value">{value}</span>
                <span>{detail}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <section aria-labelledby="admin-queue" className="admin-card">
        <Heading level={2} id="admin-queue" className="admin-card-title">
          Xếp theo độ gấp
        </Heading>
        {queue.length === 0 ? (
          <EmptyState
            headingLevel={3}
            title="Hết việc rồi"
            description="Không còn tài liệu chờ duyệt, báo cáo mới hay hồ sơ gỡ bỏ đang mở."
          />
        ) : (
          <ol className="admin-rows">
            {queue.map((item) => (
              <li key={item.id} className="admin-row queue-row">
                <span data-tone={item.tone} className="admin-chip">
                  {item.label}
                </span>
                <div className="min-w-0">
                  <Text as="p" display="block" weight="semibold">
                    {item.title}
                  </Text>
                  <Text as="p" display="block" color="secondary">
                    {item.detail}
                  </Text>
                </div>
                <Button
                  size="lg"
                  label={item.action}
                  aria-label={`${item.action}: ${item.title}`}
                  href={item.href}
                />
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
