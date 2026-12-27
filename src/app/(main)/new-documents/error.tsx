"use client";

import { useEffect } from "react";
import { ErrorMessage } from "@/components/site/error-message";

/** Lỗi ở trang tài liệu mới vẫn giữ navbar và footer của khung trang. */
export default function NewDocumentsError({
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
