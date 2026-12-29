"use client";

import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import type { AdminStats } from "@/lib/admin-stats";
import { formatFileSize, stripSamplePrefix } from "@/lib/format";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentStatus, DocumentType } from "@/lib/types";
import {
  formatNumber,
  formatWeek,
  GrowthChart,
  SchoolBars,
  ShareBar,
  WeekColumns,
} from "./charts";

/** Thứ tự cố định để mỗi loại luôn giữ một màu, xem `[data-type]`. */
const typeOrder: readonly DocumentType[] = ["lab", "exam", "slide", "note"];
const statusLabels = [
  ["published", "Đang hiện"],
  ["pending", "Chờ duyệt"],
  ["rejected", "Bị từ chối"],
  ["hidden", "Tạm ẩn"],
  ["removed", "Đã gỡ"],
] as const satisfies readonly (readonly [DocumentStatus, string])[];

function ChartCard({
  title,
  note,
  isWide = false,
  children,
}: {
  title: string;
  note?: string;
  isWide?: boolean;
  children: ReactNode;
}) {
  return (
    <section data-wide={isWide} className="admin-card chart-card">
      <div>
        <Heading level={3} className="admin-card-title">
          {title}
        </Heading>
        {note !== undefined && (
          <Text as="p" display="block" color="secondary">
            {note}
          </Text>
        )}
      </div>
      {children}
    </section>
  );
}

function StatTiles({ stats }: { stats: AdminStats }) {
  const thisWeek = stats.weeks.at(-1);
  const tiles = [
    {
      name: "documents",
      label: "Tài liệu đang hiện",
      value: formatNumber(stats.documents),
      detail: `${formatNumber(stats.courses)} môn đã có tài liệu`,
    },
    {
      name: "downloads",
      label: "Lượt tải",
      value: formatNumber(stats.downloads),
      detail: "Tính từ ngày đầu",
    },
    {
      name: "members",
      label: "Thành viên",
      value: formatNumber(stats.members),
      detail: `${formatNumber(thisWeek?.members ?? 0)} người mới tuần này`,
    },
    {
      name: "storage",
      label: "Kho tệp",
      value: formatFileSize(stats.storageBytes),
      detail: `Nhận tối đa ${formatFileSize(stats.storageLimit)}`,
    },
  ];
  return (
    <ul className="stat-tiles">
      {tiles.map(({ name, label, value, detail }) => (
        <li key={name} data-tile={name} className="stat-tile">
          <span>{label}</span>
          <strong className="stat-value">{value}</strong>
          {name === "storage" && (
            <progress
              aria-label="Dung lượng đã dùng"
              max={stats.storageLimit}
              value={stats.storageBytes}
              className="request-bar"
            />
          )}
          <span className="stat-detail">{detail}</span>
        </li>
      ))}
    </ul>
  );
}

function WeekTable({ weeks }: Pick<AdminStats, "weeks">) {
  return (
    <details className="stats-table">
      <summary>Xem bảng số liệu 12 tuần</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Tuần từ</th>
            <th scope="col">Đang hiện</th>
            <th scope="col">Gửi lên</th>
            <th scope="col">Thành viên mới</th>
          </tr>
        </thead>
        <tbody>
          {weeks.toReversed().map(({ start, total, submitted, members }) => (
            <tr key={start}>
              <th scope="row">{formatWeek(start)}</th>
              <td>{formatNumber(total)}</td>
              <td>{formatNumber(submitted)}</td>
              <td>{formatNumber(members)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Số liệu của cả kho: thẻ số, biểu đồ và bảng. */
export function StatsBoard({ stats }: { stats: AdminStats }) {
  const typeCounts = new Map(
    stats.types.map((item) => [item.type, item.count]),
  );
  const statusCounts = new Map(
    stats.statuses.map((item) => [item.status, item.count]),
  );
  const sum = (name: "submitted" | "members") =>
    formatNumber(stats.weeks.reduce((total, week) => total + week[name], 0));

  return (
    <section aria-labelledby="admin-stats" className="stats-board">
      <Heading level={2} id="admin-stats" className="stats-title">
        Số liệu của kho
      </Heading>
      <StatTiles stats={stats} />
      <div className="chart-grid">
        <ChartCard
          isWide
          title="Kho lớn lên theo tuần"
          note="Tổng tài liệu đang hiện, 12 tuần gần nhất"
        >
          <GrowthChart weeks={stats.weeks} />
        </ChartCard>
        <ChartCard title="Loại tài liệu">
          <ShareBar
            items={typeOrder.map((type) => ({
              key: type,
              label: documentTypeLabels[type],
              count: typeCounts.get(type) ?? 0,
            }))}
          />
        </ChartCard>
        <ChartCard
          title="Bài gửi lên"
          note={`${sum("submitted")} bài trong 12 tuần`}
        >
          <WeekColumns
            weeks={stats.weeks}
            name="submitted"
            label="Bài gửi lên theo tuần"
            unit="bài gửi lên"
          />
        </ChartCard>
        <ChartCard
          title="Thành viên mới"
          note={`${sum("members")} người trong 12 tuần`}
        >
          <WeekColumns
            weeks={stats.weeks}
            name="members"
            label="Thành viên mới theo tuần"
            unit="thành viên mới"
          />
        </ChartCard>
        <ChartCard title="Trạng thái bài đăng">
          <dl className="fact-list">
            {statusLabels.map(([status, label]) => (
              <div key={status}>
                <dt>{label}</dt>
                <dd>{formatNumber(statusCounts.get(status) ?? 0)}</dd>
              </div>
            ))}
          </dl>
        </ChartCard>
        <ChartCard isWide title="Tài liệu theo trường">
          {stats.schools.length === 0 ? (
            <Text as="p" display="block" color="secondary">
              Chưa có tài liệu nào đang hiện.
            </Text>
          ) : (
            <SchoolBars items={stats.schools} />
          )}
        </ChartCard>
        <ChartCard title="Tải nhiều nhất">
          {stats.top.length === 0 ? (
            <Text as="p" display="block" color="secondary">
              Chưa có lượt tải nào. Có người tải thì tài liệu sẽ hiện ở đây.
            </Text>
          ) : (
            <ol className="top-list">
              {stats.top.map(({ id, title, downloads }) => (
                <li key={id}>
                  <Link
                    href={`/documents/${id}`}
                    type="inherit"
                    color="inherit"
                  >
                    {stripSamplePrefix(title)}
                  </Link>
                  <span>{formatNumber(downloads)} lượt tải</span>
                </li>
              ))}
            </ol>
          )}
        </ChartCard>
      </div>
      <WeekTable weeks={stats.weeks} />
    </section>
  );
}
