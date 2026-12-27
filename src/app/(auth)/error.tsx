"use client";

import { useEffect } from "react";
import { ErrorMessage } from "@/components/site/error-message";

export default function AuthError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorMessage onRetry={retry} />;
}
