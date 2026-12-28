"use client";

import { useEffect } from "react";
import { captureException } from "@sentry/nextjs";
import { ErrorMessage } from "@/components/site/error-message";
import { SiteShell } from "@/components/site/site-shell";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    captureException(error);
    console.error(error);
  }, [error]);

  return (
    <SiteShell>
      <ErrorMessage onRetry={retry} />
    </SiteShell>
  );
}
