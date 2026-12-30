"use client";

import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Text } from "@astryxdesign/core/Text";
import { formatDay } from "@/lib/day-series";
import { formatDateTime, formatFileSize } from "@/lib/format";
import { lockLevelLabels } from "@/lib/labels";
import {
  ADMIN_LOG_DAYS,
  blockedGroups,
  blockedKinds,
  SECURITY_LOG_DAYS,
  securityKindLabels,
  securityPeriods,
  type ActivityName,
  type CheckState,
  type SecurityKind,
  type SecurityReport,
} from "@/lib/security";
import {
  checkTexts,
  countKinds,
  describeAdminAction,
  describeRequest,
  foldDays,
  getChange,
  getDailyActivity,
  getDailyCounts,
  getHourSlots,
  getReportDays,
  getSecurityAlerts,
  loginRefusedKinds,
  sum,
} from "@/lib/security-summary";
import { RefreshIcon } from "@/themes/vnudocs/icons";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { useSecurity } from "./admin-data";
import { AdminHeader } from "./admin-frame";
import { ChartCard, MoreCharts, NoData } from "./chart-card";
import { ShareBar } from "./charts";
import { ListLoading } from "./list-loading";
import {
  Columns,
  DataTable,
  Donut,
  formatNumber,
  LineChart,
  Meter,
  RankBars,
  toDayTicks,
  type SeriesTone,
} from "./plot";

const sections = [
  { id: "events", label: "Yêu cầu bị chặn" },
  { id: "accounts", label: "Đăng nhập, tài khoản" },
  { id: "activity", label: "Hoạt động" },
  { id: "admins", label: "Quản trị viên" },
  { id: "system", label: "Hệ thống" },
] as const;
type SectionId = (typeof sections)[number]["id"];

const checkStates: Record<
  CheckState,
  { label: string; tone: string; rank: number }
> = {
  fail: { label: "Chưa đạt", tone: "overdue", rank: 0 },
  warn: { label: "Nên bổ sung", tone: "near", rank: 1 },
  ok: { label: "Đạt", tone: "live", rank: 2 },
};
const deviceLabels = {
  phone: "Điện thoại",
  computer: "Máy tính",
  tablet: "Máy tính bảng",
  other: "Không rõ",
} as const;
const deviceTones: Record<keyof typeof deviceLabels, SeriesTone> = {
  phone: 1,
  computer: 2,
  tablet: 3,
  other: 4,
};
const activityCharts: readonly { name: ActivityName; label: string }[] = [
  { name: "downloads", label: "Lượt tải" },
  { name: "uploads", label: "Bài gửi lên" },
  { name: "members", label: "Thành viên mới" },
  { name: "reports", label: "Báo cáo vi phạm" },
  { name: "takedowns", label: "Yêu cầu gỡ bỏ" },
  { name: "feedback", label: "Thư góp ý" },
];

/** Cột theo ngày, khoảng dài thì mỗi cột là bảy ngày. */
function DayColumns({
  label,
  unit,
  days,
  values,
}: {
  label: string;
  unit: string;
  days: readonly string[];
  values: readonly number[];
}) {
  const bars = foldDays(days, values);
  return (
    <Columns
      label={label}
      ticks={bars.map((bar) => ({
        key: bar.from,
        label: formatDay(bar.from),
        title:
          bar.days === 1
            ? `Ngày ${formatDay(bar.from)}`
            : `${bar.days} ngày từ ${formatDay(bar.from)}`,
      }))}
      values={bars.map(({ value }) => value)}
      describe={(index) => [`${formatNumber(bars[index].value)} ${unit}`]}
    />
  );
}

/** Phải nằm trong Suspense. */
export function Security() {
  const search = useSearchParams();
  const days =
    securityPeriods.find((item) => String(item) === search.get("days")) ?? 30;
  const report = useSecurity(days);
  return (
    <>
      <AdminHeader title="An ninh" />
      <div className="admin-tools">
        <SegmentedControl
          label="Khoảng thời gian"
          size="lg"
          value={String(days)}
          onChange={(value) =>
            writeSearch(
              buildSearch({ days: value === "30" ? null : value }),
              "replace",
            )
          }
        >
          {securityPeriods.map((period) => (
            <SegmentedControlItem
              key={period}
              value={String(period)}
              label={`${period} ngày`}
            />
          ))}
        </SegmentedControl>
        {report.status === "ready" && (
          <div className="security-fresh">
            <Text color="secondary">
              Cập nhật {formatDateTime(report.value.generatedAt)}
            </Text>
            <Button
              size="lg"
              label="Đọc lại"
              icon={<RefreshIcon className="size-5" />}
              onClick={report.reload}
            />
          </div>
        )}
      </div>
      {report.status === "ready" ? (
        <Report report={report.value} />
      ) : (
        <ListLoading
          error={report.status === "failed" ? report.error : null}
          onRetry={report.status === "failed" ? report.retry : () => undefined}
        />
      )}
    </>
  );
}

function Report({ report }: { report: SecurityReport }) {
  return (
    <>
      <Alerts report={report} />
      <Tiles report={report} />
      <nav aria-label="Các phần của trang an ninh">
        <ul className="security-jumps">
          {sections.map(({ id, label }) => (
            <li key={id}>
              <a href={`#an-ninh-${id}`}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>
      <Blocked report={report} />
      <Accounts report={report} />
      <Activity report={report} />
      <Admins report={report} />
      <System report={report} />
    </>
  );
}

function Section({
  id,
  title,
  note,
  children,
}: {
  id: SectionId;
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={`an-ninh-${id}`}
      aria-labelledby={`an-ninh-${id}-ten`}
      className="stats-board security-section"
    >
      <div>
        <Heading level={2} id={`an-ninh-${id}-ten`} className="stats-title">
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

function Alerts({ report }: { report: SecurityReport }) {
  const alerts = getSecurityAlerts(report);
  return (
    <section aria-labelledby="an-ninh-can-xem" className="admin-card">
      <Heading level={2} id="an-ninh-can-xem" className="admin-card-title">
        {alerts.length === 0 ? "Không có gì bất thường" : "Nên xem trước"}
      </Heading>
      {alerts.length === 0 ? (
        <NoData>
          Cấu hình đạt cả, hôm nay không có lỗi máy chủ hay lần thử vào khu quản
          trị nào.
        </NoData>
      ) : (
        <ul className="admin-rows">
          {alerts.map(({ id, tone, title, detail, section }) => (
            <li key={id} className="admin-row security-alert">
              <span data-tone={tone} className="admin-chip">
                {tone === "overdue"
                  ? "Cần sửa"
                  : tone === "urgent"
                    ? "Xem ngay"
                    : "Để ý"}
              </span>
              <div className="min-w-0">
                <Text as="p" display="block" weight="semibold">
                  {title}
                </Text>
                <Text as="p" display="block" color="secondary">
                  {detail}
                </Text>
              </div>
              <a
                href={`#an-ninh-${section}`}
                aria-label={`Xem chi tiết: ${title}`}
                className="security-more"
              >
                Xem chi tiết
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function describeChange(change: number | null, days: number): string {
  if (change === null) return `Trong ${days} ngày, chưa có kỳ trước để so`;
  if (change === 0) return `Bằng ${days} ngày trước đó`;
  return `${change > 0 ? "Tăng" : "Giảm"} ${formatNumber(Math.abs(change))} so với ${days} ngày trước`;
}

function Tiles({ report }: { report: SecurityReport }) {
  const tiles: {
    label: string;
    kinds: readonly SecurityKind[];
    tile: string;
  }[] = [
    { label: "Yêu cầu bị chặn", kinds: blockedKinds, tile: "downloads" },
    { label: "Đăng nhập thành công", kinds: ["login_ok"], tile: "documents" },
    {
      label: "Đăng nhập bị từ chối",
      kinds: loginRefusedKinds,
      tile: "members",
    },
    {
      label: "Thử vào khu quản trị",
      kinds: ["admin_denied"],
      tile: "members",
    },
    { label: "Lỗi máy chủ", kinds: ["server_error"], tile: "storage" },
  ];
  const passed = report.checks.filter(({ state }) => state === "ok").length;
  return (
    <ul className="stat-tiles security-tiles">
      {tiles.map(({ label, kinds, tile }) => (
        <li key={label} data-tile={tile} className="stat-tile">
          <span>{label}</span>
          <strong className="stat-value">
            {formatNumber(countKinds(report, kinds))}
          </strong>
          <span className="stat-detail">
            {describeChange(getChange(report, kinds), report.days)}
          </span>
        </li>
      ))}
      <li data-tile="documents" className="stat-tile">
        <span>Cấu hình an toàn</span>
        <strong className="stat-value">
          {passed}/{report.checks.length}
        </strong>
        <span className="stat-detail">mục đã đạt</span>
      </li>
    </ul>
  );
}

const Code = ({ children }: { children: string }) => (
  <code className="case-code security-code">{children}</code>
);

const joinKinds = (kinds: readonly SecurityKind[]) =>
  kinds
    .map((kind) => securityKindLabels[kind])
    .map((label, index) =>
      index === 0 ? label : label.charAt(0).toLowerCase() + label.slice(1),
    )
    .join(", ");

const toRequest = (action: string) => {
  const text = describeRequest(action);
  return text === null ? <Code>{action}</Code> : text;
};

const groupNotes: Record<(typeof blockedGroups)[number]["id"], string> = {
  speed: "Bấm, tìm hoặc tải liên tục vượt mức cho phép",
  access: "Làm việc không được phép, hoặc gửi từ trang web khác",
  data: "Gửi dữ liệu sai, tệp lạ hoặc không qua bước xác minh",
  login: "Dùng email ngoài VNU hoặc đăng nhập không xong",
};
const RECENT_SHOWN = 4;

function Blocked({ report }: { report: SecurityReport }) {
  const days = getReportDays(report);
  const groups = blockedGroups.map(({ id, label, kinds }) => ({
    id,
    label,
    values: getDailyCounts(report, kinds),
  }));
  const byKind = blockedKinds
    .map((kind) => ({
      key: kind,
      label: securityKindLabels[kind],
      count: countKinds(report, [kind]),
    }))
    .filter(({ count }) => count > 0)
    .toSorted((a, b) => b.count - a.count);
  const totals = days.map((_, index) =>
    sum(groups.map(({ values }) => values[index])),
  );
  const slots = getHourSlots(report);
  const busiest = slots.toSorted((a, b) => b.count - a.count)[0];
  const empty = "Chưa có yêu cầu nào bị chặn trong khoảng này.";
  return (
    <Section
      id="events"
      title="Yêu cầu bị chặn"
      note={
        report.since === null
          ? "Nhật ký vừa bắt đầu, chưa có sự kiện nào."
          : `Nhật ký có dữ liệu từ ${formatDateTime(report.since)}, giữ ${SECURITY_LOG_DAYS} ngày rồi tự xóa.`
      }
    >
      <div className="chart-grid">
        <ChartCard
          isWide
          title="Bị chặn theo ngày"
          note={`${formatNumber(sum(totals))} lần trong ${report.days} ngày, hôm nay ${formatNumber(totals.at(-1) ?? 0)} lần`}
        >
          <DayColumns
            label="Yêu cầu bị chặn theo ngày"
            unit="lần"
            days={days}
            values={totals}
          />
        </ChartCard>
        <ChartCard title="Vì sao bị chặn">
          <RankBars
            unit="lần"
            items={groups
              .map(({ id, label, values }) => ({
                key: id,
                label,
                detail: groupNotes[id],
                count: sum(values),
              }))
              .toSorted((a, b) => b.count - a.count)}
          />
        </ChartCard>
        <ChartCard
          isWide
          title="Hay bị chặn lúc mấy giờ"
          note={
            busiest.count === 0
              ? empty
              : `Nhiều nhất từ ${busiest.from} đến ${busiest.to} giờ`
          }
        >
          <Columns
            label="Yêu cầu bị chặn theo giờ trong ngày"
            ticks={slots.map(({ from, to }) => ({
              key: String(from),
              label: `${from}h`,
              title: `${from} đến ${to} giờ`,
            }))}
            values={slots.map(({ count }) => count)}
            describe={(index) => [`${formatNumber(slots[index].count)} lần`]}
          />
        </ChartCard>
        <ChartCard title="Vừa xảy ra">
          {report.recent.length === 0 ? (
            <NoData>{empty}</NoData>
          ) : (
            <ol className="top-list">
              {report.recent
                .slice(0, RECENT_SHOWN)
                .map(({ kind, action, caller, count, lastAt }) => (
                  <li key={kind + action + caller + lastAt}>
                    <strong>
                      {securityKindLabels[kind]}
                      {count > 1 && `, ${formatNumber(count)} lần`}
                    </strong>
                    <span>{toRequest(action)}</span>
                    <span>{formatDateTime(lastAt)}</span>
                  </li>
                ))}
            </ol>
          )}
        </ChartCard>
      </div>
      <MoreCharts summary="Xem lý do cụ thể, chỗ bị nhắm tới và nơi gọi">
        <ChartCard title="Lý do cụ thể">
          {byKind.length === 0 ? (
            <NoData>{empty}</NoData>
          ) : (
            <RankBars unit="lần" items={byKind} />
          )}
        </ChartCard>
        <ChartCard
          title="Chỗ bị nhắm tới"
          note="Việc người gọi định làm khi bị chặn"
        >
          {report.actions.length === 0 ? (
            <NoData>{empty}</NoData>
          ) : (
            <RankBars
              unit="lần"
              items={report.actions.map(({ action, kind, count }) => ({
                key: action + kind,
                label: toRequest(action),
                detail: securityKindLabels[kind],
                count,
              }))}
            />
          )}
        </ChartCard>
        <ChartCard
          title="Nơi gọi nhiều nhất"
          note="Mã thay cho địa chỉ mạng, web không lưu địa chỉ thật"
        >
          {report.callers.length === 0 ? (
            <NoData>{empty}</NoData>
          ) : (
            <RankBars
              unit="lần"
              items={report.callers.map(({ caller, count, kinds, lastAt }) => ({
                key: caller,
                label: <Code>{caller}</Code>,
                detail: `${joinKinds(kinds)}. Lần cuối ${formatDateTime(lastAt)}`,
                count,
              }))}
            />
          )}
        </ChartCard>
      </MoreCharts>
      <DataTable
        summary="Xem bảng yêu cầu bị chặn theo ngày"
        heads={["Ngày", ...groups.map(({ label }) => label), "Tổng"]}
        rows={days
          .map((day, index) => {
            const values = groups.map((group) => group.values[index]);
            return {
              key: day,
              cells: [formatDay(day), ...values, sum(values)],
            };
          })
          .toReversed()}
      />
    </Section>
  );
}

function Accounts({ report }: { report: SecurityReport }) {
  const { sessions, accounts, downloaders, sanctions } = report;
  const locked = accounts.temporary + accounts.permanent;
  const unready = Math.max(0, accounts.total - accounts.ready);
  return (
    <Section id="accounts" title="Đăng nhập và tài khoản">
      <div className="chart-grid">
        <ChartCard isWide title="Đăng nhập theo ngày">
          <LineChart
            label="Lượt đăng nhập theo ngày"
            ticks={toDayTicks(getReportDays(report))}
            series={[
              {
                label: "Thành công",
                tone: 1,
                values: getDailyCounts(report, ["login_ok"]),
              },
              {
                label: "Bị từ chối",
                tone: 2,
                values: getDailyCounts(report, loginRefusedKinds),
              },
            ]}
          />
        </ChartCard>
        <ChartCard
          title="Thiết bị đang đăng nhập"
          note={`${formatNumber(sessions.users)} người đang mở ${formatNumber(sessions.active)} phiên`}
        >
          <Donut
            label="Phiên đang mở theo thiết bị"
            unit="phiên"
            items={sessions.devices.map(({ device, count }) => ({
              key: device,
              label: deviceLabels[device],
              tone: deviceTones[device],
              count,
            }))}
          />
        </ChartCard>
        <ChartCard title="Tình trạng tài khoản">
          <ShareBar
            items={[
              {
                key: "good",
                label: "Bình thường",
                tone: 1,
                count: Math.max(0, accounts.ready - accounts.warning - locked),
              },
              {
                key: "locked",
                label: "Đang khóa",
                tone: 2,
                count: locked,
              },
              {
                key: "new",
                label: "Chưa xong hồ sơ",
                tone: 3,
                count: unready,
              },
              {
                key: "warning",
                label: "Bị cảnh cáo",
                tone: 4,
                count: accounts.warning,
              },
            ]}
          />
        </ChartCard>
        <ChartCard
          title="Tải nhiều nhất 24 giờ qua"
          note="Tải quá nhiều có thể là lấy cả kho về"
        >
          {downloaders.length === 0 ? (
            <NoData>Chưa ai tải tài liệu trong 24 giờ qua.</NoData>
          ) : (
            <RankBars
              unit="tài liệu"
              items={downloaders.map(({ id, nickname, count }) => ({
                key: id,
                label: nickname,
                count,
              }))}
            />
          )}
        </ChartCard>
        <ChartCard
          title="Mở từ nhiều mạng"
          note="Tài khoản đang đăng nhập từ 4 mạng trở lên"
        >
          {sessions.spread.length === 0 ? (
            <NoData>Không có tài khoản nào như vậy.</NoData>
          ) : (
            <ul className="top-list">
              {sessions.spread.map((item) => (
                <li key={item.id}>
                  <strong>{item.nickname}</strong>
                  <span>
                    {item.networks} mạng, {item.sessions} phiên đang mở
                  </span>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>
      <MoreCharts summary="Xem trình duyệt và tài khoản đã xử lý">
        <ChartCard title="Trình duyệt">
          {sessions.browsers.length === 0 ? (
            <NoData>Chưa có phiên nào đang mở.</NoData>
          ) : (
            <RankBars
              unit="phiên"
              items={sessions.browsers.map(({ browser, count }) => ({
                key: browser,
                label: browser,
                count,
              }))}
            />
          )}
        </ChartCard>
        <ChartCard
          title="Đã xử lý tài khoản"
          note={`Trong ${report.days} ngày`}
        >
          {sanctions.length === 0 ? (
            <NoData>Chưa xử lý tài khoản nào.</NoData>
          ) : (
            <RankBars
              unit="lần"
              items={sanctions.map(({ level, count }) => ({
                key: level,
                label: level === "lifted" ? "Gỡ xử lý" : lockLevelLabels[level],
                count,
              }))}
            />
          )}
        </ChartCard>
      </MoreCharts>
    </Section>
  );
}

function Activity({ report }: { report: SecurityReport }) {
  const [picked, setPicked] = useState<ActivityName>("downloads");
  const charts = activityCharts.map((chart) => ({
    ...chart,
    values: getDailyActivity(report, chart.name),
  }));
  const shown = charts.find(({ name }) => name === picked) ?? charts[0];
  const total = sum(shown.values);
  return (
    <Section
      id="activity"
      title="Hoạt động trên web"
      note="Chọn một mục để xem theo ngày. Cột vọt lên bất thường thì nên xem kỹ."
    >
      <div className="admin-card chart-card">
        <ul className="activity-picks">
          {charts.map(({ name, label, values }) => (
            <li key={name}>
              <button
                type="button"
                aria-pressed={name === picked}
                onClick={() => setPicked(name)}
                className="activity-pick"
              >
                <span>{label}</span>
                <strong>{formatNumber(sum(values))}</strong>
              </button>
            </li>
          ))}
        </ul>
        <Text as="p" display="block" color="secondary">
          {shown.label}: hôm nay {formatNumber(shown.values.at(-1) ?? 0)}, trung
          bình {formatNumber(Math.round((total / report.days) * 10) / 10)} mỗi
          ngày
        </Text>
        <DayColumns
          label={`${shown.label} theo ngày`}
          unit="lượt"
          days={getReportDays(report)}
          values={shown.values}
        />
      </div>
    </Section>
  );
}

function Admins({ report }: { report: SecurityReport }) {
  return (
    <Section
      id="admins"
      title="Quản trị viên"
      note={`Mọi thay đổi do quản trị viên làm đều được ghi lại, giữ ${ADMIN_LOG_DAYS} ngày.`}
    >
      <div className="chart-grid">
        <ChartCard
          title="Ai đang có quyền"
          note="Thấy người lạ ở đây thì gỡ quyền ngay"
        >
          <ul className="top-list">
            {report.admins.map(
              ({ id, nickname, lastSeenAt, sessions, actions }) => (
                <li key={id}>
                  <strong>{nickname ?? "Chưa đặt nickname"}</strong>
                  <span>
                    {lastSeenAt === null
                      ? "Không có phiên nào đang mở"
                      : `Dùng gần nhất ${formatDateTime(lastSeenAt)}, ${sessions} phiên đang mở`}
                  </span>
                  <span>
                    {formatNumber(actions)} thay đổi trong {report.days} ngày
                  </span>
                </li>
              ),
            )}
          </ul>
        </ChartCard>
        <ChartCard isWide title="Nhật ký thay đổi">
          {report.adminActions.length === 0 ? (
            <NoData>Chưa có thay đổi nào được ghi.</NoData>
          ) : (
            <ol className="action-log">
              {report.adminActions.map((item) => (
                <li key={item.id}>
                  <span>{describeAdminAction(item)}</span>
                  <span>{item.nickname ?? "Tài khoản đã xóa"}</span>
                  <time dateTime={item.createdAt}>
                    {formatDateTime(item.createdAt)}
                  </time>
                </li>
              ))}
            </ol>
          )}
        </ChartCard>
      </div>
    </Section>
  );
}

function System({ report }: { report: SecurityReport }) {
  const { storage, checks, lastMaintenance } = report;
  const meters = [
    {
      label: "Tài liệu và ảnh đại diện",
      value: storage.documents + storage.avatars,
      max: storage.documentsLimit,
    },
    {
      label: "Ảnh, video thông báo",
      value: storage.announcements,
      max: storage.announcementsLimit,
    },
    {
      label: "Ảnh trong thư góp ý",
      value: storage.feedback,
      max: storage.feedbackLimit,
    },
  ];
  return (
    <Section id="system" title="Hệ thống">
      <div className="chart-grid">
        <ChartCard isWide title="Cấu hình an toàn">
          <ul className="check-list">
            {checks
              .toSorted(
                (a, b) => checkStates[a.state].rank - checkStates[b.state].rank,
              )
              .map(({ id, state }) => (
                <li key={id}>
                  <div className="min-w-0">
                    <Text as="p" display="block" weight="semibold">
                      {checkTexts[id].label}
                    </Text>
                    {state !== "ok" && (
                      <Text as="p" display="block" color="secondary">
                        {checkTexts[id].fix}
                      </Text>
                    )}
                  </div>
                  <span
                    data-tone={checkStates[state].tone}
                    className="admin-chip"
                  >
                    {checkStates[state].label}
                  </span>
                </li>
              ))}
          </ul>
        </ChartCard>
        <ChartCard title="Dung lượng kho">
          {meters.map(({ label, value, max }) => (
            <Meter
              key={label}
              label={label}
              value={value}
              max={max}
              text={`${formatFileSize(value)} trên ${formatFileSize(max)}`}
            />
          ))}
        </ChartCard>
        <ChartCard
          isWide
          title="Lỗi máy chủ theo ngày"
          note="Yêu cầu hỏng do web, không phải do người dùng"
        >
          <DayColumns
            label="Lỗi máy chủ theo ngày"
            unit="lỗi"
            days={getReportDays(report)}
            values={getDailyCounts(report, ["server_error"])}
          />
        </ChartCard>
        <ChartCard
          title="Dọn dẹp hằng ngày"
          note="Xóa tệp tạm và nhật ký đã hết hạn"
        >
          <Text as="p" display="block">
            {lastMaintenance === null
              ? "Chưa thấy chạy lần nào từ khi có nhật ký."
              : `Chạy gần nhất ${formatDateTime(lastMaintenance)}.`}
          </Text>
        </ChartCard>
      </div>
    </Section>
  );
}
