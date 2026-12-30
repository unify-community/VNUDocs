import type { VisitDay } from "@/lib/admin-stats";
import { getLastDays } from "@/lib/day-series";
import type { AdminFeedback } from "@/lib/feedback";
import {
  activityNames,
  SECURITY_LOG_DAYS,
  type SecurityKind,
  type SecurityPeriod,
  type SecurityReport,
} from "@/lib/security";
import { MOCK_NOW } from "./runtime";
import { mockUsers } from "./users";

/* Số liệu mẫu để xem biểu đồ, không phải số liệu của web. Mọi trang dùng tới
   đều ghi "Dữ liệu mẫu". */

const DAY = 86_400_000;
const now = Date.parse(MOCK_NOW);
const before = (ms: number) => new Date(now - ms).toISOString();

/** Số giả ngẫu nhiên nhưng không đổi giữa các lần mở. */
const vary = (seed: number, max: number) => {
  const value = Math.sin(seed * 12.9898) * 43_758.5453;
  return Math.floor((value - Math.floor(value)) * (max + 1));
};

export const mockVisits: VisitDay[] = getLastDays(30, MOCK_NOW).map(
  (day, index) => ({
    day,
    members: 14 + Math.round(index * 0.7) + vary(index + 1, 14),
    guests: 24 + Math.round(index * 1.1) + vary(index + 50, 26),
  }),
);

const dailyMax: Partial<Record<SecurityKind, number>> = {
  login_ok: 38,
  login_domain: 5,
  login_failed: 3,
  rate_limit: 9,
  admin_denied: 1,
  access_denied: 3,
  origin: 2,
  human: 4,
  bad_input: 6,
  bad_file: 2,
};

const [first, second, third, fourth] = mockUsers;

export function getMockSecurity(days: SecurityPeriod): SecurityReport {
  const list = getLastDays(SECURITY_LOG_DAYS, MOCK_NOW);
  const all = list.flatMap((day, index) =>
    (Object.entries(dailyMax) as [SecurityKind, number][]).map(
      ([kind, max], order) => ({
        day,
        kind,
        count:
          vary(index * 11 + order, max) +
          (kind === "login_ok" ? 12 : 0) +
          (kind === "rate_limit" && index % 17 === 9 ? 34 : 0),
      }),
    ),
  );
  if (list[80] !== undefined)
    all.push({ day: list[80], kind: "server_error", count: 3 });
  const start = SECURITY_LOG_DAYS - days;
  const inPeriod = new Set(list.slice(start));
  const inPrevious = new Set(list.slice(Math.max(0, start - days), start));
  const events = all.filter(({ day, count }) => count > 0 && inPeriod.has(day));
  const previous = new Map<SecurityKind, number>();
  for (const { day, kind, count } of all)
    if (inPrevious.has(day))
      previous.set(kind, (previous.get(kind) ?? 0) + count);

  return {
    days,
    generatedAt: MOCK_NOW,
    since: before((SECURITY_LOG_DAYS - 1) * DAY),
    lastMaintenance: before(9 * 3_600_000),
    events,
    previous: [...previous].map(([kind, count]) => ({ kind, count })),
    hours: Array.from({ length: 7 * 24 }, (_, index) => {
      const hour = index % 24;
      const peak = hour >= 19 && hour <= 23 ? 9 : hour >= 8 ? 4 : 1;
      return {
        weekday: Math.floor(index / 24) + 1,
        hour,
        count: vary(index + 7, peak),
      };
    }),
    actions: [
      { action: "GET /documents/:id/download", kind: "rate_limit", count: 96 },
      { action: "POST /upload", kind: "bad_input", count: 41 },
      { action: "GET /search", kind: "rate_limit", count: 37 },
      { action: "PUT /documents/:id/vote", kind: "origin", count: 18 },
      { action: "GET /admin", kind: "admin_denied", count: 11 },
      { action: "POST /takedown", kind: "human", count: 9 },
    ],
    callers: [
      ["a41f09c2be77", 84, ["rate_limit"]],
      ["7c0d5e88f1a3", 39, ["bad_input", "human"]],
      ["e92b7714cd05", 21, ["admin_denied", "access_denied"]],
      ["03fa66d1b98e", 12, ["login_domain"]],
      ["58ce20ab4417", 8, ["origin"]],
    ].map(([caller, count, kinds], index) => ({
      caller: caller as string,
      count: count as number,
      kinds: kinds as SecurityKind[],
      lastAt: before((index * 7 + 1) * 3_600_000),
    })),
    recent: (
      [
        ["rate_limit", "GET /documents/:id/download", "a41f09c2be77", 14],
        ["bad_input", "POST /upload", "7c0d5e88f1a3", 2],
        ["admin_denied", "GET /admin", "e92b7714cd05", 1],
        ["login_domain", "GET /auth/callback/google", "03fa66d1b98e", 3],
        ["origin", "PUT /documents/:id/vote", "58ce20ab4417", 1],
        ["human", "POST /takedown", "7c0d5e88f1a3", 1],
      ] as const
    ).map(([kind, action, caller, count], index) => ({
      kind,
      action,
      caller,
      count,
      lastAt: before((index * 3 + 0.4) * 3_600_000),
    })),
    activity: activityNames.flatMap((name, order) =>
      list
        .slice(start)
        .map((day, index) => ({
          name,
          day,
          count: vary(index * 5 + order * 31, [7, 90, 3, 1, 6, 2][order]),
        }))
        .filter(({ count }) => count > 0),
    ),
    sessions: {
      active: 57,
      users: 41,
      devices: [
        { device: "phone", count: 31 },
        { device: "computer", count: 23 },
        { device: "tablet", count: 3 },
      ],
      browsers: [
        { browser: "Chrome", count: 29 },
        { browser: "Safari", count: 17 },
        { browser: "Edge", count: 7 },
        { browser: "Firefox", count: 4 },
      ],
      spread: [
        { id: second.id, nickname: second.nickname, networks: 5, sessions: 6 },
      ],
    },
    downloaders: [second, third, fourth].map(({ id, nickname }, index) => ({
      id,
      nickname,
      count: [38, 21, 9][index],
    })),
    accounts: {
      total: 132,
      ready: 121,
      admins: 2,
      warning: 3,
      temporary: 2,
      permanent: 1,
    },
    admins: mockUsers
      .filter(({ role }) => role === "admin")
      .map(({ id, nickname }, index) => ({
        id,
        nickname,
        lastSeenAt: before((index + 1) * 5 * 3_600_000),
        sessions: index + 1,
        actions: 18 - index * 7,
      })),
    sanctions: [
      { level: "warning", count: 3 },
      { level: "temporary", count: 2 },
      { level: "lifted", count: 1 },
    ],
    adminActions: (
      [
        ["PATCH /documents/:id", "published"],
        ["PATCH /admin/feedback/:id", "done"],
        ["PATCH /documents/:id", "rejected"],
        ["POST /admin/users/:id/sanctions", "warning"],
        ["PATCH /admin/takedown/:id", "hide"],
        ["POST /admin/announcements", null],
      ] as const
    ).map(([action, detail], index) => ({
      id: `mau-${index}`,
      nickname: first.nickname,
      action,
      detail,
      target: null,
      createdAt: before((index * 6 + 2) * 3_600_000),
    })),
    storage: {
      documents: 2_310_000_000,
      avatars: 14_000_000,
      announcements: 96_000_000,
      feedback: 12_000_000,
      documentsLimit: 9_000_000_000,
      announcementsLimit: 500_000_000,
      feedbackLimit: 200_000_000,
    },
    checks: [
      { id: "https", state: "ok" },
      { id: "secret", state: "ok" },
      { id: "database", state: "ok" },
      { id: "storage", state: "ok" },
      { id: "human", state: "ok" },
      { id: "domains", state: "ok" },
      { id: "cron", state: "ok" },
      { id: "maintenance", state: "ok" },
      { id: "monitoring", state: "warn" },
      { id: "mock", state: "fail" },
    ],
  };
}

export const mockFeedback: AdminFeedback[] = (
  [
    [
      "bug",
      "new",
      "/courses",
      3,
      "Bấm nút lọc trên điện thoại thì danh sách nhảy lên đầu trang.",
    ],
    [
      "idea",
      "new",
      "/library",
      20,
      "Cho xếp tài liệu đã lưu vào từng thư mục theo môn thì dễ tìm hơn.",
    ],
    [
      "content",
      "read",
      "/new-documents",
      51,
      "Có một tài liệu ghi nhầm kỳ học, đúng ra là học kỳ 2.",
    ],
    [
      "security",
      "done",
      "/settings",
      98,
      "Tôi đăng xuất ở máy thư viện rồi mà muốn đăng xuất luôn các máy khác.",
    ],
  ] as const
).map(([kind, status, page, hours, message], index) => ({
  id: `00000000-0000-4000-8000-00000000f0${index}0`,
  kind,
  status,
  page,
  message: `[Mẫu] ${message}`,
  note: status === "done" ? "Đã thêm vào danh sách việc." : null,
  createdAt: before(hours * 3_600_000),
  handledAt: status === "new" ? null : before((hours - 2) * 3_600_000),
  handlerNickname: status === "new" ? null : first.nickname,
  sender: {
    id: [second, third, fourth, second][index].id,
    nickname: [second, third, fourth, second][index].nickname,
    school: [second, third, fourth, second][index].school,
  },
  images: [],
}));
