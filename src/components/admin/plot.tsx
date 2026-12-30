"use client";

import {
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { getAxisMax } from "@/lib/admin-stats";
import { formatDay } from "@/lib/day-series";

/* Khung và các kiểu biểu đồ dùng chung. Vẽ bằng SVG và CSS, màu lấy từ token. */

const numberFormat = new Intl.NumberFormat("vi-VN");
export const formatNumber = (value: number) => numberFormat.format(value);

export const withVars = (vars: Record<`--${string}`, string | number>) =>
  vars as CSSProperties;

export interface Tick {
  key: string;
  /** Chữ dưới trục. */
  label: string;
  /** Dòng đầu của ô số. */
  title: string;
}
export const toDayTicks = (days: readonly string[]): Tick[] =>
  days.map((day) => ({
    key: day,
    label: formatDay(day),
    title: `Ngày ${formatDay(day)}`,
  }));

export type SeriesTone = 1 | 2 | 3 | 4;
export interface Series {
  label: string;
  tone: SeriesTone;
  values: readonly number[];
}
interface TipLine {
  text: string;
  tone?: SeriesTone;
}

const MAX_LABELS = 5;

/**
 * Trục, đường kẻ và ô số khi rê chuột hoặc chạm. Bàn phím dùng phím mũi tên để
 * đi qua từng mốc.
 */
export function Plot({
  label,
  ticks,
  max,
  isSmall = false,
  describe,
  children,
}: {
  label: string;
  ticks: readonly Tick[];
  max: number;
  isSmall?: boolean;
  /** Các dòng trong ô số của một mốc. */
  describe: (index: number) => TipLine[];
  children: (active: number | null) => ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const last = ticks.length - 1;
  const labelStep = Math.ceil(ticks.length / (isSmall ? 3 : MAX_LABELS));

  const pick = ({ clientX, currentTarget }: PointerEvent<HTMLDivElement>) => {
    const { left, width } = currentTarget.getBoundingClientRect();
    const index = Math.floor(((clientX - left) / width) * ticks.length);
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

  const tick = active === null ? undefined : ticks[active];
  return (
    <div className="week-chart">
      <div
        role="group"
        aria-label={`${label}. Dùng phím mũi tên để xem từng mốc.`}
        tabIndex={0}
        data-small={isSmall || undefined}
        onKeyDown={move}
        onFocus={() => setActive((current) => current ?? last)}
        onBlur={() => setActive(null)}
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={() => setActive(null)}
        className="week-plot"
      >
        {(isSmall ? [1, 0] : [1, 0.5, 0]).map((level) => (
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
          {tick !== undefined && active !== null && (
            <div
              data-side={active > last / 2 ? "left" : "right"}
              className="week-tip"
              style={withVars({ "--at": (active + 0.5) / ticks.length })}
            >
              <strong>{tick.title}</strong>
              {describe(active).map(({ text, tone }) => (
                <span key={text} className="week-tip-line">
                  {tone !== undefined && (
                    <span
                      aria-hidden
                      data-series={tone}
                      className="share-key"
                    />
                  )}
                  {text}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
      <div aria-hidden className="week-axis">
        {ticks.map(({ key, label: text }, index) => (
          <span key={key}>{(last - index) % labelStep === 0 && text}</span>
        ))}
      </div>
    </div>
  );
}

/** Tên của từng màu, kèm tổng. */
export function Legend({ series }: { series: readonly Series[] }) {
  return (
    <ul className="chart-legend">
      {series.map(({ label, tone, values }) => (
        <li key={label}>
          <span aria-hidden data-series={tone} className="share-key" />
          {label}
          <strong>
            {formatNumber(values.reduce((total, value) => total + value, 0))}
          </strong>
        </li>
      ))}
    </ul>
  );
}

const describeSeries = (series: readonly Series[]) => (index: number) =>
  series.map(({ label, tone, values }) => ({
    text: `${label}: ${formatNumber(values[index] ?? 0)}`,
    tone: series.length > 1 ? tone : undefined,
  }));

/** Cột chồng nhau. Một chuỗi thì thành cột thường. */
export function StackedColumns({
  label,
  ticks,
  series,
  isSmall,
}: {
  label: string;
  ticks: readonly Tick[];
  series: readonly Series[];
  isSmall?: boolean;
}) {
  const totals = ticks.map((_, index) =>
    series.reduce((total, { values }) => total + (values[index] ?? 0), 0),
  );
  const max = getAxisMax(totals);
  return (
    <>
      {series.length > 1 && <Legend series={series} />}
      <Plot
        label={label}
        ticks={ticks}
        max={max}
        isSmall={isSmall}
        describe={describeSeries(series)}
      >
        {(active) => (
          <div aria-hidden className="week-columns stack-columns">
            {ticks.map(({ key }, index) => (
              <span
                key={key}
                data-dim={active !== null && active !== index}
                style={withVars({
                  "--level": totals[index] / max,
                  "--i": (index / ticks.length) * 12,
                })}
              >
                {series.map(({ label: name, tone, values }) =>
                  values[index] > 0 ? (
                    <span
                      key={name}
                      data-series={tone}
                      style={withVars({ "--share": values[index] })}
                    />
                  ) : null,
                )}
              </span>
            ))}
          </div>
        )}
      </Plot>
    </>
  );
}

/** Vài đường trên cùng một trục. */
export function LineChart({
  label,
  ticks,
  series,
}: {
  label: string;
  ticks: readonly Tick[];
  series: readonly Series[];
}) {
  const max = getAxisMax(series.flatMap(({ values }) => values));
  const toX = (index: number) => (index + 0.5) / ticks.length;
  return (
    <>
      <Legend series={series} />
      <Plot
        label={label}
        ticks={ticks}
        max={max}
        describe={describeSeries(series)}
      >
        {(active) => (
          <>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
              className="growth-lines"
            >
              {series.map(({ label: name, tone, values }) => (
                <path
                  key={name}
                  data-series={tone}
                  className="series-line"
                  d={values
                    .map(
                      (value, index) =>
                        `${index ? "L" : "M"}${toX(index) * 100} ${100 - (value / max) * 100}`,
                    )
                    .join("")}
                />
              ))}
            </svg>
            {active !== null && (
              <span
                aria-hidden
                className="week-cross"
                style={withVars({ "--at": toX(active) })}
              />
            )}
            {active !== null &&
              series.map(({ label: name, tone, values }) => (
                <span
                  key={name}
                  aria-hidden
                  data-series={tone}
                  className="growth-dot"
                  style={withVars({
                    "--at": toX(active),
                    "--level": values[active] / max,
                  })}
                />
              ))}
          </>
        )}
      </Plot>
    </>
  );
}

/** Đường nhỏ trong thẻ số, chỉ để nhìn chiều hướng. */
export function Sparkline({ values }: { values: readonly number[] }) {
  const max = Math.max(1, ...values);
  const last = Math.max(1, values.length - 1);
  return (
    <svg
      viewBox="0 0 100 24"
      preserveAspectRatio="none"
      aria-hidden
      className="sparkline"
    >
      <path
        d={values
          .map(
            (value, index) =>
              `${index ? "L" : "M"}${(index / last) * 100} ${23 - (value / max) * 22}`,
          )
          .join("")}
      />
    </svg>
  );
}

/** Thanh ngang, nhiều nhất đứng trước. */
export function RankBars({
  items,
  unit,
}: {
  items: readonly {
    key: string;
    label: ReactNode;
    detail?: string;
    count: number;
  }[];
  unit: string;
}) {
  const max = Math.max(1, ...items.map(({ count }) => count));
  return (
    <ol className="rank-bars">
      {items.map(({ key, label, detail, count }, index) => (
        <li key={key}>
          <span className="rank-name">{label}</span>
          <strong>
            {formatNumber(count)}
            <span className="sr-only"> {unit}</span>
          </strong>
          <span
            aria-hidden
            className="school-bar"
            style={withVars({ "--level": count / max, "--i": index })}
          />
          {detail !== undefined && (
            <span className="rank-detail">{detail}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

const weekdays = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const weekdayNames = [
  "Thứ hai",
  "Thứ ba",
  "Thứ tư",
  "Thứ năm",
  "Thứ sáu",
  "Thứ bảy",
  "Chủ nhật",
];
const SLOT_HOURS = 2;
const slots = Array.from({ length: 24 / SLOT_HOURS }, (_, i) => i * SLOT_HOURS);

/** Bảng nhiệt theo thứ và giờ. Cũng là một bảng thật cho trình đọc màn hình. */
export function HeatTable({
  label,
  hours,
}: {
  label: string;
  hours: readonly { weekday: number; hour: number; count: number }[];
}) {
  const [active, setActive] = useState<string | null>(null);
  const counts = new Map<string, number>();
  for (const { weekday, hour, count } of hours) {
    const key = `${weekday - 1}-${hour - (hour % SLOT_HOURS)}`;
    counts.set(key, (counts.get(key) ?? 0) + count);
  }
  const max = Math.max(1, ...counts.values());
  const [busiest] = [...counts].toSorted((a, b) => b[1] - a[1]);
  const shown = active ?? busiest?.[0];
  const describe = (key: string) => {
    const [weekday, slot] = key.split("-").map(Number);
    return `${weekdayNames[weekday]}, ${slot} đến ${slot + SLOT_HOURS} giờ: ${formatNumber(counts.get(key) ?? 0)} yêu cầu`;
  };
  return (
    <div className="heat">
      <table aria-label={label}>
        <thead>
          <tr>
            <td />
            {slots.map((slot) => (
              <th key={slot} scope="col">
                <span className="sr-only">Từ </span>
                {slot}h
              </th>
            ))}
          </tr>
        </thead>
        <tbody onPointerLeave={() => setActive(null)}>
          {weekdays.map((name, weekday) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              {slots.map((slot) => {
                const key = `${weekday}-${slot}`;
                const count = counts.get(key) ?? 0;
                return (
                  <td
                    key={slot}
                    data-active={active === key || undefined}
                    data-empty={count === 0 || undefined}
                    style={withVars({ "--level": count / max })}
                    onPointerEnter={() => setActive(key)}
                    onPointerDown={() => setActive(key)}
                  >
                    <span className="sr-only">{count}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p aria-hidden className="heat-note">
        {shown === undefined
          ? "Chưa có yêu cầu nào bị chặn."
          : active === null
            ? `Đông nhất: ${describe(shown)}`
            : describe(shown)}
      </p>
    </div>
  );
}
