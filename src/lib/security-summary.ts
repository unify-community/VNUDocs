import { getLastDays } from "./day-series";
import {
  blockedGroups,
  blockedKinds,
  type ActivityName,
  type CheckId,
  type SecurityKind,
  type SecurityReport,
} from "./security";

/* Các phép tính của trang An ninh. Chỉ dùng số máy chủ trả về, không ước tính. */

export const getReportDays = ({ days, generatedAt }: SecurityReport) =>
  getLastDays(days, generatedAt);

/** Số sự kiện mỗi ngày của vài loại, ngày không có gì là 0. */
export function getDailyCounts(
  report: SecurityReport,
  kinds: readonly SecurityKind[],
): number[] {
  const counts = new Map<string, number>();
  for (const { day, kind, count } of report.events)
    if (kinds.includes(kind)) counts.set(day, (counts.get(day) ?? 0) + count);
  return getReportDays(report).map((day) => counts.get(day) ?? 0);
}

export function getDailyActivity(
  report: SecurityReport,
  name: ActivityName,
): number[] {
  const counts = new Map(
    report.activity
      .filter((item) => item.name === name)
      .map(({ day, count }) => [day, count]),
  );
  return getReportDays(report).map((day) => counts.get(day) ?? 0);
}

const MAX_BARS = 31;
const WEEK = 7;

/** Khoảng dài thì gộp bảy ngày một cột, để cột không mảnh như sợi chỉ. */
export function foldDays(
  days: readonly string[],
  values: readonly number[],
): { from: string; days: number; value: number }[] {
  const size = days.length > MAX_BARS ? WEEK : 1;
  const folded = [];
  for (let end = days.length; end > 0; end -= size) {
    const start = Math.max(0, end - size);
    folded.unshift({
      from: days[start],
      days: end - start,
      value: sum(values.slice(start, end)),
    });
  }
  return folded;
}

const SLOT_HOURS = 3;

/** Tổng theo từng khung ba giờ trong ngày. */
export function getHourSlots({ hours }: Pick<SecurityReport, "hours">) {
  return Array.from({ length: 24 / SLOT_HOURS }, (_, index) => {
    const from = index * SLOT_HOURS;
    const to = from + SLOT_HOURS;
    return {
      from,
      to,
      count: sum(
        hours
          .filter(({ hour }) => hour >= from && hour < to)
          .map(({ count }) => count),
      ),
    };
  });
}

export const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);

const sumKinds = (
  items: readonly { kind: SecurityKind; count: number }[],
  kinds: readonly SecurityKind[],
) => sum(items.filter(({ kind }) => kinds.includes(kind)).map((i) => i.count));

export const countKinds = (
  report: SecurityReport,
  kinds: readonly SecurityKind[],
) => sumKinds(report.events, kinds);

/** null khi nhật ký chưa đủ dài để có kỳ trước. */
export function getChange(
  report: SecurityReport,
  kinds: readonly SecurityKind[],
): number | null {
  const DAY = 86_400_000;
  const previousStart =
    Date.parse(report.generatedAt) - report.days * 2 * DAY + DAY;
  if (report.since === null || Date.parse(report.since) > previousStart)
    return null;
  return countKinds(report, kinds) - sumKinds(report.previous, kinds);
}

export const checkTexts: Record<CheckId, { label: string; fix: string }> = {
  https: {
    label: "Web chạy bằng HTTPS",
    fix: "BETTER_AUTH_URL phải bắt đầu bằng https.",
  },
  secret: {
    label: "Khóa ký phiên đủ dài",
    fix: "BETTER_AUTH_SECRET cần ít nhất 32 ký tự ngẫu nhiên.",
  },
  database: {
    label: "Kết nối cơ sở dữ liệu có mã hóa",
    fix: "Thêm sslmode=require vào DATABASE_URL.",
  },
  human: {
    label: "Có bước xác minh người thật",
    fix: "Đặt đủ hai khóa Turnstile để chặn gửi tự động.",
  },
  storage: {
    label: "Kho tệp riêng tư đã nối",
    fix: "Đặt đủ bốn biến R2.",
  },
  domains: {
    label: "Chỉ nhận email của VNU",
    fix: "ALLOWED_EMAIL_DOMAINS đang trống.",
  },
  mock: {
    label: "Đã tắt chế độ dữ liệu mẫu",
    fix: "Bỏ NEXT_PUBLIC_MOCK_SESSION trên bản chạy thật.",
  },
  cron: {
    label: "Việc dọn dẹp có khóa bảo vệ",
    fix: "Đặt CRON_SECRET.",
  },
  maintenance: {
    label: "Dọn dẹp hằng ngày đang chạy",
    fix: "Hơn 2 ngày chưa thấy chạy. Xem lại lịch cron trên Vercel.",
  },
  monitoring: {
    label: "Có nơi nhận báo lỗi",
    fix: "Đặt SENTRY_DSN để biết ngay khi web lỗi.",
  },
};

export interface SecurityAlert {
  id: string;
  tone: "overdue" | "urgent" | "near";
  title: string;
  detail: string;
  /** Phần của trang nói rõ hơn. */
  section: "events" | "accounts" | "admins" | "system";
}

const SPIKE_MIN = 20;
const SPIKE_RATIO = 3;
const MANY_DOWNLOADS = 100;
const NEARLY_FULL = 0.8;

/** Những việc nên xem, nặng hơn đứng trước. Mỗi việc nêu đúng con số đã thấy. */
export function getSecurityAlerts(report: SecurityReport): SecurityAlert[] {
  const alerts: SecurityAlert[] = [];
  const failed = report.checks.filter(({ state }) => state === "fail");
  if (failed.length > 0)
    alerts.push({
      id: "checks",
      tone: "overdue",
      title: `${failed.length} mục cấu hình chưa an toàn`,
      detail: failed.map(({ id }) => checkTexts[id].fix).join(" "),
      section: "system",
    });

  const today = (kinds: readonly SecurityKind[]) =>
    getDailyCounts(report, kinds).at(-1) ?? 0;
  const errors = today(["server_error"]);
  if (errors > 0)
    alerts.push({
      id: "errors",
      tone: "urgent",
      title: `Hôm nay máy chủ lỗi ${errors} lần`,
      detail: "Xem đường nào đang lỗi ở bảng bên dưới.",
      section: "events",
    });
  const intrusions = today(["admin_denied"]);
  if (intrusions > 0)
    alerts.push({
      id: "admin",
      tone: "urgent",
      title: `Hôm nay có ${intrusions} lần thử vào khu quản trị`,
      detail: "Đều đã bị chặn vì không có quyền.",
      section: "events",
    });
  const blocked = getDailyCounts(report, blockedKinds);
  const before = blocked.slice(0, -1);
  const average = sum(before) / Math.max(1, before.length);
  const current = blocked.at(-1) ?? 0;
  if (current >= SPIKE_MIN && current >= average * SPIKE_RATIO)
    alerts.push({
      id: "spike",
      tone: "urgent",
      title: `Hôm nay chặn ${current} yêu cầu, nhiều hơn hẳn mọi ngày`,
      detail: `Những ngày trước trung bình ${Math.round(average)} yêu cầu mỗi ngày.`,
      section: "events",
    });
  const { spread } = report.sessions;
  if (spread.length > 0)
    alerts.push({
      id: "spread",
      tone: "near",
      title: `${spread.length} tài khoản đang mở từ 4 mạng trở lên`,
      detail: "Có thể do đổi mạng liên tục, hoặc nhiều người dùng chung.",
      section: "accounts",
    });
  const heavy = report.downloaders.filter(
    ({ count }) => count >= MANY_DOWNLOADS,
  );
  if (heavy.length > 0)
    alerts.push({
      id: "downloads",
      tone: "near",
      title: `${heavy.length} tài khoản tải từ ${MANY_DOWNLOADS} tài liệu trong 24 giờ`,
      detail: heavy.map(({ nickname }) => nickname).join(", "),
      section: "accounts",
    });
  const { storage } = report;
  const isNearlyFull = [
    [storage.documents + storage.avatars, storage.documentsLimit],
    [storage.announcements, storage.announcementsLimit],
    [storage.feedback, storage.feedbackLimit],
  ].some(([used, limit]) => used >= limit * NEARLY_FULL);
  if (isNearlyFull)
    alerts.push({
      id: "storage",
      tone: "near",
      title: "Kho tệp sắp đầy",
      detail: "Đã dùng từ 80% mức cho phép.",
      section: "system",
    });
  const warned = report.checks.filter(({ state }) => state === "warn");
  if (warned.length > 0)
    alerts.push({
      id: "warnings",
      tone: "near",
      title: `${warned.length} mục cấu hình nên bổ sung`,
      detail: warned.map(({ id }) => checkTexts[id].fix).join(" "),
      section: "system",
    });
  return alerts;
}

const actionTexts: Readonly<Record<string, string>> = {
  "PATCH /documents/:id": "Duyệt tài liệu",
  "DELETE /documents/:id": "Xóa tài liệu",
  "POST /documents/:id/restore": "Khôi phục tài liệu",
  "PATCH /admin/takedown/:id": "Xử lý yêu cầu gỡ bỏ",
  "PATCH /admin/reports/:id": "Đóng báo cáo",
  "POST /admin/users/:id/sanctions": "Xử lý tài khoản",
  "DELETE /admin/users/:id/avatar": "Gỡ ảnh đại diện",
  "POST /admin/schools": "Thêm trường",
  "PATCH /admin/schools/:id": "Sửa trường",
  "POST /admin/courses": "Thêm môn học",
  "PATCH /admin/courses/:id": "Sửa môn học",
  "POST /admin/announcements": "Viết thông báo",
  "PATCH /admin/announcements/:id": "Sửa thông báo",
  "DELETE /admin/announcements/:id": "Xóa thông báo",
  "PATCH /admin/feedback/:id": "Xử lý thư góp ý",
  "DELETE /admin/feedback/:id": "Xóa thư góp ý",
};
const detailTexts: Readonly<Record<string, string>> = {
  published: "cho hiện",
  rejected: "từ chối",
  hide: "tạm ẩn",
  dismiss: "bác bỏ",
  restore: "cho hiện lại",
  remove: "gỡ hẳn",
  resolved: "đã xử lý",
  dismissed: "bỏ qua",
  warning: "cảnh cáo",
  temporary: "khóa tạm",
  permanent: "khóa vĩnh viễn",
  lifted: "gỡ xử lý",
  new: "để chưa đọc",
  read: "đang xem",
  done: "đã xong",
};
/** "Duyệt tài liệu: từ chối". Việc chưa có tên thì giữ nguyên đường dẫn. */
export function describeAdminAction({
  action,
  detail,
}: Pick<SecurityReport["adminActions"][number], "action" | "detail">) {
  const text = actionTexts[action] ?? action;
  const result = detail === null ? undefined : detailTexts[detail];
  return result === undefined ? text : `${text}: ${result}`;
}

export const loginRefusedKinds = blockedGroups[3].kinds;

const requestTexts: Readonly<Record<string, string>> = {
  "GET /documents/:id/download": "Tải tài liệu xuống",
  "POST /documents/:id/view": "Mở xem tài liệu",
  "PUT /documents/:id/vote": "Vote tài liệu",
  "POST /documents/:id/reports": "Báo cáo tài liệu",
  "POST /upload": "Tải tài liệu lên",
  "POST /upload/confirm": "Gửi tài liệu vừa tải lên",
  "GET /search": "Tìm kiếm",
  "POST /takedown": "Gửi yêu cầu gỡ bỏ",
  "POST /feedback": "Gửi góp ý",
  "POST /feedback/images": "Gửi ảnh góp ý",
  "POST /visit": "Đếm lượt truy cập",
  "GET /admin": "Mở khu quản trị",
  "GET /auth/callback/google": "Đăng nhập bằng Google",
  "POST /auth/sign-in/social": "Bắt đầu đăng nhập",
  "GET /account": "Đọc hồ sơ của mình",
};
/** null khi chỗ đó chưa có tên, lúc ấy hiện thẳng đường dẫn. */
export const describeRequest = (action: string): string | null =>
  requestTexts[action] ??
  (/^\w+ \/admin\//.test(action) ? "Một phần của khu quản trị" : null);
