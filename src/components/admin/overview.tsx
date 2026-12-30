"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { buildQueue, getCaseUrgency } from "@/lib/admin-queue";
import { formatDate } from "@/lib/format";
import type { IsoDateTime } from "@/lib/types";
import { useAdminData } from "./admin-context";
import { CatPeek } from "@/components/illustrations/cats";
import { HeroScene } from "@/components/illustrations/hero-scenes";
import {
  MembersArt,
  ReportArt,
  ReviewArt,
  ShieldArt,
} from "@/components/illustrations/admin-art";
import { useSession } from "@/lib/session/session-provider";
import { useStats } from "./admin-data";
import type { AdminSummary } from "./admin-types";
import { ListLoading } from "./list-loading";
import { StatsBoard } from "./stats";

/** Số việc gấp nhất hiện sẵn, phần còn lại bấm mới hiện. */
const QUEUE_PREVIEW = 5;

function getOldestText(dates: readonly IsoDateTime[]): string {
  const [oldest] = dates.toSorted((a, b) => Date.parse(a) - Date.parse(b));
  return oldest === undefined
    ? "Không còn việc nào"
    : `Lâu nhất từ ${formatDate(oldest)}`;
}

export function AdminOverview() {
  const { summary, now } = useAdminData();
  const stats = useStats();
  return (
    <>
      <Hello />
      {summary.status === "ready" ? (
        <Summary {...summary.value} />
      ) : summary.status === "failed" ? (
        <ListLoading error={summary.error} onRetry={summary.retry} />
      ) : (
        <ListLoading error={null} onRetry={() => undefined} />
      )}
      {stats.status === "ready" ? (
        <StatsBoard stats={stats.value} now={now} />
      ) : (
        <ListLoading
          error={stats.status === "failed" ? stats.error : null}
          onRetry={stats.status === "failed" ? stats.retry : () => undefined}
        />
      )}
    </>
  );
}

/** Lời chào đầu trang, kèm số việc đang chờ. */
function Hello() {
  const { user } = useSession();
  const { summary, isSample } = useAdminData();
  let text = "Đang xem có việc gì mới.";
  if (summary.status === "ready") {
    const { documentCount, reportCount, caseCount, feedbackCount } =
      summary.value;
    const total = documentCount + reportCount + caseCount + feedbackCount;
    text =
      total === 0
        ? "Không còn việc nào đang chờ, bạn nghỉ được rồi."
        : `Có ${total} việc đang chờ bạn xem.`;
  } else if (summary.status === "failed") {
    text = "Chưa đọc được danh sách việc.";
  }
  return (
    <div className="admin-hello">
      <div className="admin-hello-text">
        <Heading level={1} type="display-2" color="inherit">
          Chào {user?.nickname ?? "bạn"}
        </Heading>
        <p>{text}</p>
        {isSample && <p className="admin-hello-sample">Dữ liệu mẫu</p>}
      </div>
      <div aria-hidden className="admin-hello-art">
        <CatPeek className="admin-hello-cat" />
        <span>
          <HeroScene type="exam" />
        </span>
        <span>
          <HeroScene type="slide" />
        </span>
      </div>
    </div>
  );
}

function Summary({
  documentCount,
  reportCount,
  caseCount,
  feedbackCount,
  documents,
  reports,
  cases,
}: AdminSummary) {
  const { now } = useAdminData();
  const [isExpanded, setIsExpanded] = useState(false);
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
      Art: ReviewArt,
      href: "/admin/moderation",
      label: "Tài liệu chờ duyệt",
      value: documentCount,
      detail: getOldestText(documents.map((item) => item.uploadedAt)),
    },
    {
      tone: "butter",
      Art: ReportArt,
      href: "/admin/takedown?tab=reports",
      label: "Báo cáo mới",
      value: reportCount,
      detail: getOldestText(reports.map((item) => item.createdAt)),
    },
    {
      tone: "mulberry",
      Art: ShieldArt,
      href: "/admin/takedown",
      label: "Yêu cầu gỡ bỏ đang mở",
      value: caseCount,
      detail: caseText,
    },
    {
      tone: "lilac",
      Art: MembersArt,
      href: "/admin/feedback",
      label: "Thư góp ý mới",
      value: feedbackCount,
      detail: feedbackCount === 0 ? "Đã đọc hết" : "Chưa ai đọc",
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
        {cards.map(({ tone, Art, href, label, value, detail }) => (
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
                <Art />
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
            {queue
              .slice(0, isExpanded ? undefined : QUEUE_PREVIEW)
              .map((item) => (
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
        {!isExpanded && queue.length > QUEUE_PREVIEW && (
          <Button
            size="lg"
            label={`Xem thêm ${queue.length - QUEUE_PREVIEW} việc`}
            onClick={() => setIsExpanded(true)}
            className="admin-more"
          />
        )}
      </section>
    </>
  );
}
