"use client";

import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "./globals.css";
import { headingFont } from "./fonts";
import { ErrorMessage } from "@/components/site/error-message";
import { useEffect } from "react";
import { captureException } from "@sentry/nextjs";

/** Chỉ hiện khi chính layout gốc bị lỗi, nên không dùng navbar hay Providers. */
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    captureException(error);
  }, [error]);
  return (
    <html
      lang="vi"
      data-theme="light"
      data-astryx-theme="vnudocs"
      className={headingFont.variable}
    >
      <body className="min-h-dvh bg-body">
        <title>Trang gặp lỗi | VNUDocs</title>
        <main>
          <ErrorMessage onRetry={retry} />
        </main>
      </body>
    </html>
  );
}
