export type SearchParamValue = string | string[] | null | undefined;

// Chỉ để đọc đường dẫn tương đối, không gọi tới địa chỉ này.
const BASE = "http://vnudocs.invalid";
/** Quay về các trang này thì người dùng lại bị chuyển đi tiếp. */
const passingPages = new Set(["/login", "/onboarding", "/account-locked"]);

/**
 * Đường dẫn an toàn để quay về sau khi đăng nhập. Chỉ nhận đường dẫn nội bộ bắt
 * đầu bằng đúng một dấu "/", còn lại về trang chủ.
 */
export function getSafeNext(value: SearchParamValue): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  // Trình duyệt đọc "\" như "/" và bỏ qua ký tự điều khiển như tab.
  if (/[\\\u0000-\u001f\u007f]/.test(value)) return "/";
  if (value.startsWith("//") || !URL.canParse(value, BASE)) return "/";
  const { pathname, search, hash } = new URL(value, BASE);
  // "/..//evil.com" chỉ lộ ra hai dấu "/" sau khi rút gọn.
  if (pathname.startsWith("//") || passingPages.has(pathname)) return "/";
  return `${pathname}${search}${hash}`;
}

/** Thêm ?next= vào đường dẫn, bỏ qua khi đích là trang chủ. */
export function withNext(href: string, next: SearchParamValue): string {
  const target = getSafeNext(next);
  if (target === "/") return href;
  const separator = href.includes("?") ? "&" : "?";
  return `${href}${separator}next=${encodeURIComponent(target)}`;
}
