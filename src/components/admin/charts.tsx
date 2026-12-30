"use client";

import { SchoolBadge } from "@/components/school-badge";
import { getAxisMax, type StatsWeek } from "@/lib/admin-stats";
import { formatDay } from "@/lib/day-series";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";
import {
  Columns,
  formatNumber,
  Plot,
  withVars,
  type SeriesTone,
  type Tick,
} from "./plot";

/* Biểu đồ của trang tổng quan. */

const toWeekTicks = (weeks: readonly StatsWeek[]): Tick[] =>
  weeks.map(({ start }) => ({
    key: start,
    label: formatDay(start),
    title: `Tuần từ ${formatDay(start)}`,
  }));

/** Đường tổng cộng dồn, tô nhạt phần dưới. */
export function GrowthChart({ weeks }: { weeks: readonly StatsWeek[] }) {
  const max = getAxisMax(weeks.map(({ total }) => total));
  const points = weeks.map(({ total }, index) => ({
    x: (index + 0.5) / weeks.length,
    y: total / max,
  }));
  const line = points
    .map(({ x, y }, index) => `${index ? "L" : "M"}${x * 100} ${100 - y * 100}`)
    .join("");
  const edge = 50 / weeks.length;
  return (
    <Plot
      label="Tổng tài liệu đang hiện theo tuần"
      ticks={toWeekTicks(weeks)}
      max={max}
      describe={(index) => [
        { text: `${formatNumber(weeks[index].total)} tài liệu đang hiện` },
        { text: `${formatNumber(weeks[index].submitted)} bài gửi lên` },
      ]}
    >
      {(active) => {
        const index = active ?? points.length - 1;
        const { x, y } = points[index];
        return (
          <>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
              className="growth-lines"
            >
              <path
                d={`${line}L${100 - edge} 100L${edge} 100Z`}
                className="growth-area"
              />
              <path d={line} className="growth-line" />
            </svg>
            {active !== null && (
              <span
                aria-hidden
                className="week-cross"
                style={withVars({ "--at": x })}
              />
            )}
            <span
              aria-hidden
              className="growth-dot"
              style={withVars({ "--at": x, "--level": y })}
            />
          </>
        );
      }}
    </Plot>
  );
}

/** Cột của từng tuần. */
export function WeekColumns({
  weeks,
  name,
  label,
  unit,
}: {
  weeks: readonly StatsWeek[];
  name: "submitted" | "members";
  label: string;
  /** Tên của con số trong ô số. */
  unit: string;
}) {
  const values = weeks.map((week) => week[name]);
  return (
    <Columns
      label={label}
      ticks={toWeekTicks(weeks)}
      values={values}
      describe={(index) => [`${formatNumber(values[index])} ${unit}`]}
    />
  );
}

/** Một thanh chia phần, kèm chú giải có số. */
export function ShareBar({
  items,
}: {
  items: readonly {
    key: string;
    label: string;
    count: number;
    /** Màu theo thứ tự chung. Loại tài liệu có màu riêng thì bỏ trống. */
    tone?: SeriesTone;
  }[];
}) {
  const total = items.reduce((sum, { count }) => sum + count, 0);
  const toPercent = (count: number) =>
    total === 0 ? 0 : Math.round((count / total) * 100);
  return (
    <div className="share">
      <div aria-hidden className="share-bar">
        {items.map(({ key, count, tone }) =>
          count === 0 ? null : (
            <span
              key={key}
              data-type={tone === undefined ? key : undefined}
              data-series={tone}
              style={withVars({ "--share": count })}
            />
          ),
        )}
      </div>
      <ul className="share-list">
        {items.map(({ key, label, count, tone }) => (
          <li key={key}>
            <span
              aria-hidden
              data-type={tone === undefined ? key : undefined}
              data-series={tone}
              className="share-key"
            />
            <span>{label}</span>
            <strong>{formatNumber(count)}</strong>
            <span className="share-percent">{toPercent(count)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Thanh ngang theo trường, nhiều nhất đứng trước. */
export function SchoolBars({
  items,
}: {
  items: readonly { school: School; count: number }[];
}) {
  const max = Math.max(1, ...items.map(({ count }) => count));
  return (
    <ol className="school-bars">
      {items.map(({ school, count }, index) => (
        <li key={school}>
          <SchoolBadge school={school} size={32} isDecorative />
          <span className="school-bar-name">{schoolLabels[school]}</span>
          <strong>{formatNumber(count)}</strong>
          <span
            aria-hidden
            className="school-bar"
            style={withVars({ "--level": count / max, "--i": index })}
          />
        </li>
      ))}
    </ol>
  );
}
