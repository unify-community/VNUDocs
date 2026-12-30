"use client";

import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import type { AdminStats } from "@/lib/admin-stats";
import { formatDay } from "@/lib/day-series";
import { formatFileSize, stripSamplePrefix } from "@/lib/format";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentStatus, DocumentType, IsoDateTime } from "@/lib/types";
import { ChartCard, MoreCharts, NoData } from "./chart-card";
import { GrowthChart, SchoolBars, WeekColumns } from "./charts";
import { DataTable, Donut, formatNumber, RankBars } from "./plot";
import { Visits } from "./visits";

/** Mỗi loại luôn giữ một màu. */
const typeOrder = [
  ["lab", 1],
  ["exam", 2],
  ["slide", 3],
  ["note", 4],
] as const satisfies readonly (readonly [DocumentType, number])[];
const statusLabels = [
  ["published", "Đang hiện"],
  ["pending", "Chờ duyệt"],
  ["rejected", "Bị từ chối"],
  ["hidden", "Tạm ẩn"],
  ["removed", "Đã gỡ"],
] as const satisfies readonly (readonly [DocumentStatus, string])[];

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

/** Số liệu của cả kho: thẻ số, biểu đồ và bảng. */
export function StatsBoard({
  stats,
  now,
}: {
  stats: AdminStats;
  now: IsoDateTime;
}) {
  const typeCounts = new Map(
    stats.types.map((item) => [item.type, item.count]),
  );
  const statusCounts = new Map(
    stats.statuses.map((item) => [item.status, item.count]),
  );
  const sum = (name: "submitted" | "members") =>
    formatNumber(stats.weeks.reduce((total, week) => total + week[name], 0));

  return (
    <>
      <section aria-labelledby="admin-visits" className="stats-board">
        <Heading level={2} id="admin-visits" className="stats-title">
          Người truy cập
        </Heading>
        <Visits {...stats} now={now} />
      </section>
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
            <Donut
              label="Tài liệu đang hiện theo loại"
              unit="tài liệu"
              items={typeOrder.map(([type, tone]) => ({
                key: type,
                tone,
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
              unit="bài"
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
              unit="người"
            />
          </ChartCard>
          <ChartCard title="Tải nhiều nhất">
            {stats.top.length === 0 ? (
              <NoData>
                Chưa có lượt tải nào. Có người tải thì tài liệu sẽ hiện ở đây.
              </NoData>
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
        <MoreCharts summary="Xem theo trường và trạng thái">
          <ChartCard isWide title="Tài liệu theo trường">
            {stats.schools.length === 0 ? (
              <NoData>Chưa có tài liệu nào đang hiện.</NoData>
            ) : (
              <SchoolBars items={stats.schools} />
            )}
          </ChartCard>
          <ChartCard title="Trạng thái bài đăng">
            <RankBars
              unit="bài"
              items={statusLabels.map(([status, label]) => ({
                key: status,
                label,
                count: statusCounts.get(status) ?? 0,
              }))}
            />
          </ChartCard>
        </MoreCharts>
        <DataTable
          summary="Xem bảng số liệu 12 tuần"
          heads={["Tuần từ", "Đang hiện", "Gửi lên", "Thành viên mới"]}
          rows={stats.weeks
            .toReversed()
            .map(({ start, total, submitted, members }) => ({
              key: start,
              cells: [formatDay(start), total, submitted, members],
            }))}
        />
      </section>
    </>
  );
}
