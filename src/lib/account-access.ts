import { withNext } from "./safe-next";
import type { SetupStep } from "./session/account-setup";
import type { Session } from "./session/session-provider";

type AccessState = Pick<Session, "status" | "setupStep">;

const setupPages: Record<SetupStep, string> = {
  profile: "/onboarding",
  terms: "/onboarding?reason=terms",
};

/** Trang người dùng xem và quản lý dữ liệu của chính mình. */
const ownDataPages: readonly string[] = ["/library", "/settings"];

const isOwnDataPage = (href: string) => {
  const pathname = href.split(/[?#]/, 1)[0] ?? "";
  return ownDataPages.some(
    (page) => pathname === page || pathname.startsWith(`${page}/`),
  );
};

/**
 * Trang phải qua trước khi làm một việc cần tài khoản: tải lên, vote, lưu, yêu
 * cầu, báo cáo. Khách được mời đăng nhập ngay tại chỗ nên không tính ở đây.
 */
export function getActionDetour(
  { status, setupStep }: AccessState,
  href: string,
): string | undefined {
  if (status === "locked") return "/account-locked";
  if (setupStep !== null) return withNext(setupPages[setupStep], href);
}

/**
 * Đích của mục Quản trị, undefined khi không hiện. Quản trị viên chưa đồng ý
 * điều khoản mới vẫn thấy mục này, và được dẫn qua bước đồng ý trước.
 */
export function getAdminHref(
  state: AccessState & Pick<Session, "user">,
): string | undefined {
  if (state.user?.role !== "admin" || state.status !== "active") return;
  return getActionDetour(state, "/admin") ?? "/admin";
}

/**
 * Trang phải chuyển tới thay vì mở `href`, undefined khi được mở. Tài khoản bị
 * khóa hay đã rút đồng ý vẫn mở được các trang dữ liệu của mình.
 */
export function getPageRedirect(
  state: AccessState,
  href: string,
): string | undefined {
  if (state.status === "guest") return withNext("/login", href);
  const canManageOwnData =
    state.status === "locked" || state.setupStep === "terms";
  if (canManageOwnData && isOwnDataPage(href)) return undefined;
  return getActionDetour(state, href);
}
