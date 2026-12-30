import { VISIT_DAYS, type AdminStats } from "@/lib/admin-stats";
import { formatDay, getLastDays } from "@/lib/day-series";
import type { IsoDateTime } from "@/lib/types";
import { ChartCard } from "./chart-card";
import {
  Columns,
  DataTable,
  Donut,
  formatNumber,
  toDayTicks,
} from "./plot";

/** Người ghé web hôm nay và 30 ngày gần nhất. */
export function Visits({
  visits,
  visitsSince,
  now,
}: Pick<AdminStats, "visits" | "visitsSince"> & { now: IsoDateTime }) {
  const byDay = new Map(visits.map((item) => [item.day, item]));
  const days = getLastDays(VISIT_DAYS, now).map(
    (day) => byDay.get(day) ?? { day, members: 0, guests: 0 },
  );
  const totals = days.map(({ members, guests }) => members + guests);
  const today = days[days.length - 1];
  const todayTotal = totals[totals.length - 1];
  const yesterday = totals[totals.length - 2];
  /** Chỉ tính những ngày đã bắt đầu đếm, để trung bình không bị kéo xuống. */
  const counted = totals.filter(
    (_, index) => visitsSince !== null && days[index].day >= visitsSince,
  );
  const lastWeek = counted.slice(-7);
  const average =
    lastWeek.length === 0
      ? 0
      : Math.round(lastWeek.reduce((a, b) => a + b, 0) / lastWeek.length);
  const peak = Math.max(...totals);
  const difference = todayTotal - yesterday;
  let comparison = "Chưa có ngày trước để so";
  if (counted.length > 1)
    comparison =
      difference === 0
        ? "Bằng hôm qua"
        : `${difference > 0 ? "Hơn" : "Kém"} hôm qua ${formatNumber(Math.abs(difference))} người`;

  return (
    <>
      <div className="chart-grid">
        <ChartCard
          isWide
          title="Người truy cập web"
          note={
            visitsSince === null
              ? "Chưa đếm được ai. Số sẽ hiện khi có người mở web."
              : `30 ngày gần nhất, đếm từ ngày ${formatDay(visitsSince)}`
          }
        >
          <dl className="visit-facts">
            <div>
              <dt>Hôm nay</dt>
              <dd className="visit-today">{formatNumber(todayTotal)}</dd>
              <dd>{comparison}</dd>
            </div>
            <div>
              <dt>Trung bình 7 ngày</dt>
              <dd className="stat-value">{formatNumber(average)}</dd>
              <dd>người mỗi ngày</dd>
            </div>
            <div>
              <dt>Đông nhất</dt>
              <dd className="stat-value">{formatNumber(peak)}</dd>
              <dd>
                {peak === 0
                  ? "chưa có"
                  : `ngày ${formatDay(days[totals.indexOf(peak)].day)}`}
              </dd>
            </div>
          </dl>
          <Columns
            label="Người truy cập theo ngày"
            ticks={toDayTicks(days.map(({ day }) => day))}
            values={totals}
            describe={(index) => [
              `${formatNumber(totals[index])} người`,
              `${formatNumber(days[index].members)} đã đăng nhập`,
              `${formatNumber(days[index].guests)} khách`,
            ]}
          />
        </ChartCard>
        <ChartCard title="Hôm nay gồm những ai">
          <Donut
            label="Người truy cập hôm nay"
            unit="người"
            items={[
              {
                key: "members",
                label: "Đã đăng nhập",
                count: today.members,
                tone: 1,
              },
              { key: "guests", label: "Khách", count: today.guests, tone: 2 },
            ]}
          />
        </ChartCard>
      </div>
      <DataTable
        summary="Xem bảng người truy cập 30 ngày"
        heads={["Ngày", "Đã đăng nhập", "Khách", "Tổng"]}
        rows={days.toReversed().map(({ day, members, guests }) => ({
          key: day,
          cells: [formatDay(day), members, guests, members + guests],
        }))}
      />
    </>
  );
}
