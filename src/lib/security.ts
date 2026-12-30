import type { IsoDateTime, LockLevel } from "./types";

/** Các loại sự kiện máy chủ ghi vào nhật ký an ninh. */
export const securityKinds = [
  "login_ok",
  "login_domain",
  "login_failed",
  "rate_limit",
  "admin_denied",
  "access_denied",
  "origin",
  "human",
  "bad_input",
  "bad_file",
  "server_error",
  "maintenance",
] as const;
export type SecurityKind = (typeof securityKinds)[number];

export const securityKindLabels: Record<SecurityKind, string> = {
  login_ok: "Đăng nhập thành công",
  login_domain: "Email ngoài VNU bị từ chối",
  login_failed: "Đăng nhập không xong",
  rate_limit: "Thao tác quá nhanh",
  admin_denied: "Vào khu quản trị khi không có quyền",
  access_denied: "Làm việc không được phép",
  origin: "Yêu cầu gửi từ trang khác",
  human: "Không qua bước xác minh",
  bad_input: "Dữ liệu gửi lên không hợp lệ",
  bad_file: "Tệp không đúng loại",
  server_error: "Lỗi máy chủ",
  maintenance: "Dọn dẹp hằng ngày",
};

/** Bốn nhóm bị chặn, theo đúng thứ tự màu trong biểu đồ. */
export const blockedGroups = [
  { id: "speed", label: "Thao tác quá nhanh", kinds: ["rate_limit"] },
  {
    id: "access",
    label: "Sai quyền hoặc sai nguồn",
    kinds: ["admin_denied", "access_denied", "origin"],
  },
  {
    id: "data",
    label: "Dữ liệu lạ, chưa xác minh",
    kinds: ["human", "bad_input", "bad_file"],
  },
  {
    id: "login",
    label: "Đăng nhập bị từ chối",
    kinds: ["login_domain", "login_failed"],
  },
] as const satisfies readonly {
  id: string;
  label: string;
  kinds: readonly SecurityKind[];
}[];
export const blockedKinds: readonly SecurityKind[] = blockedGroups.flatMap(
  ({ kinds }) => [...kinds],
);

export const securityPeriods = [7, 30, 90] as const;
export type SecurityPeriod = (typeof securityPeriods)[number];
/** Nhật ký giữ bấy nhiêu ngày rồi tự xóa. */
export const SECURITY_LOG_DAYS = 90;
export const ADMIN_LOG_DAYS = 365;

export const activityNames = [
  "uploads",
  "downloads",
  "reports",
  "takedowns",
  "members",
  "feedback",
] as const;
export type ActivityName = (typeof activityNames)[number];

export type CheckId =
  | "https"
  | "secret"
  | "human"
  | "cron"
  | "maintenance"
  | "monitoring"
  | "storage"
  | "database"
  | "mock"
  | "domains";
export type CheckState = "ok" | "warn" | "fail";

type Count<K extends string, V> = Record<K, V> & { count: number };

export interface SecurityReport {
  days: SecurityPeriod;
  generatedAt: IsoDateTime;
  /** Giờ có sự kiện đầu tiên, null khi nhật ký còn trống. */
  since: IsoDateTime | null;
  lastMaintenance: IsoDateTime | null;
  /** Chỉ có những ngày có sự kiện, theo giờ Việt Nam. */
  events: (Count<"day", string> & { kind: SecurityKind })[];
  /** Cùng số ngày, ngay trước khoảng đang xem. */
  previous: Count<"kind", SecurityKind>[];
  /** `weekday` từ 1 là thứ hai tới 7 là chủ nhật. */
  hours: { weekday: number; hour: number; count: number }[];
  actions: { action: string; kind: SecurityKind; count: number }[];
  callers: {
    caller: string;
    count: number;
    kinds: SecurityKind[];
    lastAt: IsoDateTime;
  }[];
  recent: {
    kind: SecurityKind;
    action: string;
    caller: string;
    count: number;
    lastAt: IsoDateTime;
  }[];
  activity: (Count<"day", string> & { name: ActivityName })[];
  sessions: {
    active: number;
    users: number;
    devices: Count<"device", "phone" | "tablet" | "computer" | "other">[];
    browsers: Count<"browser", string>[];
    /** Tài khoản đang mở phiên từ nhiều địa chỉ mạng. */
    spread: {
      id: string;
      nickname: string;
      networks: number;
      sessions: number;
    }[];
  };
  /** Tài khoản tải nhiều tài liệu nhất trong 24 giờ qua. */
  downloaders: { id: string; nickname: string; count: number }[];
  accounts: {
    total: number;
    ready: number;
    admins: number;
    warning: number;
    temporary: number;
    permanent: number;
  };
  admins: {
    id: string;
    nickname: string | null;
    lastSeenAt: IsoDateTime | null;
    sessions: number;
    actions: number;
  }[];
  sanctions: Count<"level", LockLevel | "lifted">[];
  adminActions: {
    id: string;
    nickname: string | null;
    action: string;
    detail: string | null;
    target: string | null;
    createdAt: IsoDateTime;
  }[];
  storage: {
    documents: number;
    avatars: number;
    announcements: number;
    feedback: number;
    documentsLimit: number;
    announcementsLimit: number;
    feedbackLimit: number;
  };
  checks: { id: CheckId; state: CheckState }[];
}
