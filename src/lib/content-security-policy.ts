const TURNSTILE = "https://challenges.cloudflare.com";

interface PolicyOptions {
  isDev: boolean;
  /** Bỏ trống khi máy dựng web chưa biết tài khoản R2. */
  r2AccountId?: string;
  sentryDsn?: string;
}

/**
 * Trang dựng sẵn không gắn được nonce, nên script viết thẳng trong trang vẫn
 * được chạy. Phần này chặn script từ máy chủ lạ và chặn gửi dữ liệu ra ngoài.
 */
export function getContentSecurityPolicy({
  isDev,
  r2AccountId,
  sentryDsn,
}: PolicyOptions): string {
  const storage = `https://*.${r2AccountId ? `${r2AccountId}.` : ""}r2.cloudflarestorage.com`;
  const sentry =
    sentryDsn && URL.canParse(sentryDsn) ? [new URL(sentryDsn).origin] : [];
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      // Bộ giải mã ảnh quét của PDF.js.
      "'wasm-unsafe-eval'",
      TURNSTILE,
      // React chỉ cần eval để dựng lại vết lỗi khi phát triển.
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:", storage],
    "media-src": ["'self'", "blob:", storage],
    "font-src": ["'self'", "data:"],
    "connect-src": [
      "'self'",
      "blob:",
      storage,
      ...sentry,
      ...(isDev ? ["ws:"] : []),
    ],
    "worker-src": ["'self'", "blob:"],
    "frame-src": [TURNSTILE],
    "form-action": ["'self'"],
    "base-uri": ["'none'"],
    "object-src": ["'none'"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, sources]) => `${name} ${sources.join(" ")}`)
    .join("; ");
}
