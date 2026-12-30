import { createHmac } from "node:crypto";
import { after } from "next/server";
import type { SecurityKind } from "@/lib/security";
import { toIpCaller } from "./ip-caller";

/** Các đoạn đường dẫn cố định. Đoạn khác là mã của một mục, thay bằng ":id". */
const fixedSegments = new Set(
  (
    "account admin announcements auth avatar bookmark bookmarks callback confirm " +
    "consent counter courses disputes documents download error export feedback " +
    "get-session google health images interaction leaderboard maintenance media " +
    "moderation notices overview reports request requests restore resubmit " +
    "sanctions schools search security seen sign-in sign-out social stats " +
    "takedown upload users view visit vote"
  ).split(" "),
);
const isFixed = (segment: string) => fixedSegments.has(segment);
const getSegments = (req: Request) =>
  new URL(req.url).pathname
    .replace(/^\/api(?=\/)/, "")
    .split("/")
    .filter(Boolean);

/** "PATCH /documents/:id". Không giữ mã, từ khóa hay tham số của người gọi. */
export function toAction(req: Request) {
  const path = getSegments(req)
    .slice(0, 6)
    .map((segment) => (isFixed(segment) ? segment : ":id"));
  return `${req.method} /${path.join("/")}`;
}

/** Mã để nhận ra cùng một nơi gọi, không đổi ngược lại thành địa chỉ được. */
export function toCallerCode(req: Request) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) return "";
  return createHmac("sha256", secret)
    .update("security-log:" + toIpCaller(req))
    .digest("hex")
    .slice(0, 12);
}

/** Lỗi nào đáng ghi. Hết phiên và nhập thiếu bước xác minh là chuyện thường. */
export function toEventKind(
  req: Request,
  status: number,
  code: string,
): SecurityKind | undefined {
  if (code === "ORIGIN") return "origin";
  if (code === "HUMAN_INVALID") return "human";
  if (status === 429) return "rate_limit";
  if (status >= 500) return "server_error";
  if (status === 415 || code === "FILE_TYPE" || code === "SIZE")
    return "bad_file";
  if (code === "INVALID_INPUT" || code.endsWith("_TICKET")) return "bad_input";
  if (status === 401 || code === "ACCESS_DENIED") {
    const [area] = getSegments(req);
    if (area === "admin" || area === "maintenance") return "admin_denied";
    if (status === 403) return "access_denied";
  }
  return undefined;
}

/** Chạy sau khi đã trả lời, để việc ghi nhật ký không làm chậm người dùng. */
function defer(work: () => Promise<void>): Promise<void> | undefined {
  const safely = async () => {
    try {
      await work();
    } catch (error) {
      // Nhật ký hỏng thì việc chính vẫn phải xong.
      console.error(
        "Security log failed",
        error instanceof Error ? error.name : "unknown",
      );
    }
  };
  try {
    after(safely);
    return undefined;
  } catch {
    // Ngoài một yêu cầu của Next, như trong test, thì chờ ghi luôn.
    return safely();
  }
}

const WRITE_GAP = 10_000;
const MAX_KEYS = 500;
const MAX_CALLERS_PER_MINUTE = 120;
/** Số lần chưa ghi của từng loại, để bị dồn dập vẫn chỉ ghi 10 giây một lần. */
const waiting = new Map<string, { count: number; writtenAt: number }>();
let minute = { startedAt: 0, writes: 0 };

/**
 * Ghi một sự kiện. Khi có quá nhiều nơi gọi cùng lúc thì bỏ mã nơi gọi và gộp
 * chung, nên một đợt tấn công không làm nghẽn cơ sở dữ liệu. Số ghi được là mức
 * ít nhất: phần đang chờ mất đi nếu máy chủ tắt.
 */
export function recordEvent(req: Request, kind: SecurityKind) {
  const now = Date.now();
  if (now - minute.startedAt > 60_000) minute = { startedAt: now, writes: 0 };
  const action = toAction(req);
  const caller =
    minute.writes >= MAX_CALLERS_PER_MINUTE || kind === "maintenance"
      ? ""
      : toCallerCode(req);
  const key = [kind, action, caller].join("|");
  const item = waiting.get(key) ?? { count: 0, writtenAt: 0 };
  item.count += 1;
  if (waiting.size >= MAX_KEYS && !waiting.has(key))
    waiting.delete(waiting.keys().next().value!);
  waiting.set(key, item);
  // Lượt đăng nhập phải đếm đủ, và đã có giới hạn riêng của nó.
  if (!kind.startsWith("login_") && now - item.writtenAt < WRITE_GAP) return;
  const { count } = item;
  item.count = 0;
  item.writtenAt = now;
  minute.writes += 1;
  return defer(async () => {
    const { insertEvent } =
      await import("@/modules/security/security.repository");
    await insertEvent({ kind, action, caller, count });
  });
}

/** Quản trị viên của yêu cầu này, và lựa chọn họ đã gửi. */
const adminRequests = new WeakMap<
  Request,
  { actorId: string; detail?: string }
>();
export function markAdmin(req: Request, actorId: string) {
  const isRead = req.method === "GET" || req.method === "HEAD";
  if (!isRead && !adminRequests.has(req)) adminRequests.set(req, { actorId });
}
export function noteAdmin(req: Request, detail: string) {
  const entry = adminRequests.get(req);
  if (entry) entry.detail = detail;
}

/** Gọi khi việc đã xong. Yêu cầu không phải của quản trị viên thì bỏ qua. */
export function recordAdminAction(req: Request) {
  const entry = adminRequests.get(req);
  const action = toAction(req);
  // Xin địa chỉ tải tệp chưa thay đổi gì.
  if (!entry || action === "POST /admin/announcements/media") return;
  const target = getSegments(req).findLast((segment) => !isFixed(segment));
  return defer(async () => {
    const { insertAdminAction } =
      await import("@/modules/security/security.repository");
    await insertAdminAction({ ...entry, action, target });
  });
}
