"use client";

import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { SchoolBadge } from "@/components/school-badge";
import { getAxisMax, type StatsWeek } from "@/lib/admin-stats";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";

/* Biểu đồ của trang tổng quan. Vẽ bằng SVG và CSS, màu lấy từ token. */

const numberFormat = new Intl.NumberFormat("vi-VN");
export const formatNumber = (value: number) => numberFormat.format(value);

/** "2026-12-28" thành "28/12". */
export const formatWeek = (start: string) =>
  start.slice(5).split("-").reverse().join("/");

const withVars = (vars: Record<`--${string}`, string | number>) =>
  vars as CSSProperties;

/**
 * Khung của biểu đồ theo tuần: trục, đường kẻ và ô số khi rê chuột. Bàn phím
 * dùng phím mũi tên để đi qua từng tuần.
 */
function WeekPlot({
  label,
  weeks,
  max,
  describe,
  children,
}: {
  label: string;
  weeks: readonly StatsWeek[];
  max: number;
  /** Các dòng trong ô số của một tuần. */
  describe: (week: StatsWeek) => string[];
  children: (active: number | null) => ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const last = weeks.length - 1;

  const pick = ({ clientX, currentTarget }: PointerEvent<HTMLDivElement>) => {
    const { left, width } = currentTarget.getBoundingClientRect();
    const index = Math.floor(((clientX - left) / width) * weeks.length);
    setActive(Math.min(last, Math.max(0, index)));
  };
  const move = (event: KeyboardEvent) => {
    const steps: Record<string, number> = {
      ArrowLeft: Math.max(0, (active ?? last + 1) - 1),
      ArrowRight: Math.min(last, (active ?? -1) + 1),
      Home: 0,
      End: last,
    };
    const next = steps[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(next);
  };

  const week = active === null ? undefined : weeks[active];
  return (
    <div className="week-chart">
      <div
        role="group"
        aria-label={`${label}. Dùng phím mũi tên để xem từng tuần.`}
        tabIndex={0}
        onKeyDown={move}
        onFocus={() => setActive((current) => current ?? last)}
        onBlur={() => setActive(null)}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={() => setActive(null)}
        className="week-plot"
      >
        {[1, 0.5, 0].map((level) => (
          <span
            key={level}
            aria-hidden
            className="week-line"
            style={withVars({ "--level": level })}
          >
            {level > 0 && formatNumber(max * level)}
          </span>
        ))}
        {children(active)}
        <div aria-live="polite">
          {week !== undefined && active !== null && (
            <div
              data-side={active > last / 2 ? "left" : "right"}
              className="week-tip"
              style={withVars({ "--at": (active + 0.5) / weeks.length })}
            >
              <strong>Tuần từ {formatWeek(week.start)}</strong>
              {describe(week).map((line) => (
                <span key={line}>{line}</span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div aria-hidden className="week-axis">
        {weeks.map(({ start }, index) => (
          <span key={start}>
            {(last - index) % 3 === 0 && formatWeek(start)}
          </span>
        ))}
      </div>
    </div>
  );
}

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
    <WeekPlot
      label="Tổng tài liệu đang hiện theo tuần"
      weeks={weeks}
      max={max}
      describe={({ total, submitted }) => [
        `${formatNumber(total)} tài liệu đang hiện`,
        `${formatNumber(submitted)} bài gửi lên`,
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
    </WeekPlot>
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
  /** Chữ sau con số, ví dụ "bài gửi lên". */
  unit: string;
}) {
  const max = getAxisMax(weeks.map((week) => week[name]));
  return (
    <WeekPlot
      label={label}
      weeks={weeks}
      max={max}
      describe={(week) => [`${formatNumber(week[name])} ${unit}`]}
    >
      {(active) => (
        <div aria-hidden data-tone={name} className="week-columns">
          {weeks.map((week, index) => (
            <span
              key={week.start}
              data-dim={active !== null && active !== index}
              style={withVars({ "--level": week[name] / max, "--i": index })}
            />
          ))}
        </div>
      )}
    </WeekPlot>
  );
}

/** Một thanh chia phần, kèm chú giải có số. */
export function ShareBar({
  items,
}: {
  items: readonly { key: string; label: string; count: number }[];
}) {
  const total = items.reduce((sum, { count }) => sum + count, 0);
  const toPercent = (count: number) =>
    total === 0 ? 0 : Math.round((count / total) * 100);
  return (
    <div className="share">
      <div aria-hidden className="share-bar">
        {items.map(({ key, count }) =>
          count === 0 ? null : (
            <span
              key={key}
              data-type={key}
              style={withVars({ "--share": count })}
            />
          ),
        )}
      </div>
      <ul className="share-list">
        {items.map(({ key, label, count }) => (
          <li key={key}>
            <span aria-hidden data-type={key} className="share-key" />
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
