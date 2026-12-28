"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { useToast } from "@astryxdesign/core/Toast";
import type { AccountPageProps } from "@/components/account/require-account";
import { saveFile } from "@/lib/save-file";
import { useErrorToast } from "@/components/use-error-toast";
import { useExportLoader } from "@/lib/session/account-actions";

/** Tài khoản bị khóa vẫn tải được dữ liệu của mình. */
export function ExportData({ user, session }: AccountPageProps) {
  const showToast = useToast();
  const showError = useErrorToast();
  const loadData = useExportLoader(user, session.isRecreated);
  const [isLoading, setIsLoading] = useState(false);

  const save = async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const data = await loadData();
      saveFile(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
        "vnudocs-du-lieu-cua-toi.json",
      );
      showToast({ body: "Đã tạo tệp dữ liệu của bạn" });
    } catch (error) {
      showError(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      size="lg"
      label="Tải dữ liệu của tôi"
      isLoading={isLoading}
      onClick={() => void save()}
    />
  );
}
