"use client";

import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import type { AccountPageProps } from "@/components/account/require-account";
import { saveFile } from "@/lib/save-file";
import { useAccountExport } from "@/lib/session/own-data";

/** Tài khoản bị khóa vẫn tải được dữ liệu của mình. */
export function ExportData({
  user,
  session,
  isSample,
}: AccountPageProps & { isSample: boolean }) {
  const showToast = useToast();
  const data = useAccountExport(user, {
    isRecreated: session.isRecreated,
    isSample,
  });

  return (
    <Button
      size="lg"
      label="Tải dữ liệu của tôi"
      onClick={() => {
        saveFile(
          new Blob([JSON.stringify(data, null, 2)], {
            type: "application/json",
          }),
          "vnudocs-du-lieu-cua-toi.json",
        );
        showToast({ body: "Đã tạo tệp dữ liệu của bạn" });
      }}
    />
  );
}
