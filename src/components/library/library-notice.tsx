import { Suspense } from "react";
import { NotOpenYet } from "@/components/account/not-open-yet";
import { LoadingCopy } from "@/components/loading-copy";

const fallback = (
  <LoadingCopy>
    <div className="account-card takedown-loading" />
  </LoadingCopy>
);

/** Tủ tài liệu và hồ sơ tranh chấp khi chưa nối với máy chủ. */
export function LibraryNotice() {
  return (
    <Suspense fallback={fallback}>
      <NotOpenYet
        title="Tủ tài liệu chưa mở"
        description="Tài liệu bạn đã góp, đã lưu và hồ sơ tranh chấp sẽ có ở đây. Những gì bạn đã lưu vẫn được giữ."
        fallback={fallback}
      />
    </Suspense>
  );
}
