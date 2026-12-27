"use client";

import { useEffect } from "react";
import { ErrorMessage } from "@/components/site/error-message";

/** Lỗi ở trang tìm kiếm vẫn giữ navbar và footer của khung trang. */
export default function SearchError({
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
