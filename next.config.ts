import type { NextConfig } from "next";
import { getContentSecurityPolicy } from "./src/lib/content-security-policy";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: getContentSecurityPolicy({
              isDev: process.env.NODE_ENV === "development",
              r2AccountId: process.env.R2_ACCOUNT_ID,
              sentryDsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
            }),
          },
          // Trình duyệt bỏ qua dòng này khi mở bằng http, như ở localhost.
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000",
          },
        ],
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
