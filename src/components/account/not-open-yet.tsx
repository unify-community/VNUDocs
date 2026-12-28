"use client";

import type { ReactNode } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { CONTACT_EMAIL } from "@/lib/legal";
import { RequireAccount } from "./require-account";

/**
 * Thay cho phần chưa nối với máy chủ, để không hiện dữ liệu mẫu như thật. Phải
 * nằm trong Suspense.
 */
export function NotOpenYet({
  title,
  description,
  fallback,
}: {
  title: string;
  description: string;
  fallback: ReactNode;
}) {
  return (
    <RequireAccount fallback={fallback}>
      {() => (
        <div className="account-card">
          <EmptyState
            headingLevel={2}
            title={title}
            description={`${description} Cần gấp thì bạn viết tới ${CONTACT_EMAIL}.`}
            className="text-balance"
            actions={
              <Button size="lg" label="Xem các môn học" href="/courses" />
            }
          />
        </div>
      )}
    </RequireAccount>
  );
}
