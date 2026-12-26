"use client";

import { useEffect } from "react";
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
    console.error(error);
  }, [error]);

  return (
    <SiteShell>
      <ErrorMessage onRetry={retry} />
    </SiteShell>
  );
}
