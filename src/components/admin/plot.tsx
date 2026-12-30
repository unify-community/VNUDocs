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
/** Ít mốc thì mốc nào cũng có chữ. */
const ALL_LABELS = 8;

/**
 * Trục, đường kẻ và ô số khi rê chuột hoặc chạm. Bàn phím dùng phím mũi tên để
 * đi qua từng mốc.
 */
export function Plot({
  label,
  ticks,
  max,
  describe,
  children,
}: {
  label: string;
  ticks: readonly Tick[];
  max: number;
  /** Các dòng trong ô số của một mốc. */
  describe: (index: number) => TipLine[];
  children: (active: number | null) => ReactNode;
}) {
  const [active, setActive] = useState<number | null>(null);
  const last = ticks.length - 1;
  const labelStep =
    ticks.length <= ALL_LABELS ? 1 : Math.ceil(ticks.length / MAX_LABELS);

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

/**
 * Mỗi mốc một cột, chỉ một màu. Cột cao nhất đậm hơn và có số ngay trên đầu,
 * nên nhìn qua là biết lúc nào nhiều nhất và nhiều bao nhiêu.
 */
export function Columns({
  label,
  ticks,
  values,
  describe,
}: {
  label: string;
  ticks: readonly Tick[];
  values: readonly number[];
  /** Các dòng trong ô số của một mốc. */
  describe: (index: number) => string[];
}) {
  const max = getAxisMax(values);
  const top = Math.max(...values);
  const peak = top > 0 ? values.lastIndexOf(top) : -1;
  return (
    <Plot
      label={label}
      ticks={ticks}
      max={max}
      describe={(index) => describe(index).map((text) => ({ text }))}
    >
      {(active) => (
        <>
          <div
            aria-hidden
            className="week-columns"
            style={withVars({ "--count": ticks.length })}
          >
            {ticks.map(({ key }, index) => (
              <span
                key={key}
                data-strong={
                  active === null ? index === peak : index === active
                }
                style={withVars({
                  "--level": values[index] / max,
                  "--i": (index / ticks.length) * 12,
                })}
              />
            ))}
          </div>
          {active === null && peak >= 0 && (
            <strong
              aria-hidden
              className="column-peak"
              style={withVars({
                "--at": (peak + 0.5) / ticks.length,
                "--level": top / max,
              })}
            >
              {formatNumber(top)}
            </strong>
          )}
        </>
      )}
    </Plot>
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

const DONUT_GAP = 1.2;

/** Vòng tròn chia phần, tối đa bốn phần. Tổng nằm ở giữa, số nằm ở chú giải. */
export function Donut({
  label,
  unit,
  items,
}: {
  label: string;
  /** Chữ dưới con số ở giữa. */
  unit: string;
  items: readonly {
    key: string;
    label: string;
    count: number;
    tone: SeriesTone;
  }[];
}) {
  const [active, setActive] = useState<string | null>(null);
  const total = items.reduce((sum, { count }) => sum + count, 0);
  const shown = items.filter(({ count }) => count > 0);
  const gap = shown.length > 1 ? DONUT_GAP : 0;
  const picked = items.find(({ key }) => key === active);
  const toPercent = (count: number) =>
    total === 0 ? 0 : Math.round((count / total) * 100);
  const parts = shown.map((item, index) => ({
    ...item,
    length: (item.count / total) * 100,
    start:
      (shown.slice(0, index).reduce((sum, { count }) => sum + count, 0) /
        total) *
      100,
  }));
  return (
    <div className="donut" onPointerLeave={() => setActive(null)}>
      <div className="donut-figure">
        <svg viewBox="0 0 42 42" aria-hidden>
          <circle cx="21" cy="21" r="15.9155" className="donut-track" />
          {parts.map(({ key, tone, length, start }) => (
            <circle
              key={key}
              cx="21"
              cy="21"
              r="15.9155"
              pathLength={100}
              data-series={tone}
              data-dim={active !== null && active !== key}
              strokeDasharray={`${Math.max(0.6, length - gap)} 100`}
              strokeDashoffset={-start - gap / 2}
              onPointerEnter={() => setActive(key)}
              onPointerDown={() => setActive(key)}
              className="donut-part"
            />
          ))}
        </svg>
        <p aria-hidden className="donut-total">
          <strong>{formatNumber(picked?.count ?? total)}</strong>
          <span>
            {picked === undefined ? unit : `${toPercent(picked.count)}%`}
          </span>
        </p>
      </div>
      <ul aria-label={label} className="share-list">
        {items.map(({ key, label: name, count, tone }) => (
          <li
            key={key}
            data-dim={active !== null && active !== key}
            onPointerEnter={() => setActive(key)}
          >
            <span aria-hidden data-series={tone} className="share-key" />
            <span>{name}</span>
            <strong>{formatNumber(count)}</strong>
            <span className="share-percent">{toPercent(count)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Đã dùng bao nhiêu trên mức cho phép. */
export function Meter({
  label,
  value,
  max,
  text,
}: {
  label: string;
  value: number;
  max: number;
  text: string;
}) {
  const percent = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="meter">
      <span>{label}</span>
      <strong>{percent}%</strong>
      <progress
        aria-label={label}
        max={max}
        value={value}
        className="request-bar"
      />
      <span className="rank-detail">{text}</span>
    </div>
  );
}

/** Mọi con số của biểu đồ, cho ai muốn đọc từng dòng. */
export function DataTable({
  summary,
  heads,
  rows,
}: {
  summary: string;
  heads: readonly string[];
  rows: readonly { key: string; cells: readonly (string | number)[] }[];
}) {
  return (
    <details className="stats-table">
      <summary>{summary}</summary>
      <div
        className="stats-table-scroll"
        tabIndex={0}
        role="group"
        aria-label={summary}
      >
        <table className="admin-table">
          <thead>
            <tr>
              {heads.map((head) => (
                <th key={head} scope="col">
                  {head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, cells: [head, ...cells] }) => (
              <tr key={key}>
                <th scope="row">{head}</th>
                {cells.map((cell, index) => (
                  <td key={heads[index + 1]}>
                    {typeof cell === "number" ? formatNumber(cell) : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
