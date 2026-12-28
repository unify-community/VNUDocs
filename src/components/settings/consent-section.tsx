"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import type { AccountPageProps } from "@/components/account/require-account";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { groupConsentLogs, type ConsentEntry } from "@/lib/consent-history";
import { consentActionLabels, consentDocTypeLabels } from "@/lib/labels";
import { LoadError } from "@/components/load-error";
import { useErrorToast } from "@/components/use-error-toast";
import {
  useAccountActions,
  useConsentHistory,
} from "@/lib/session/account-actions";

const getEntryName = ({ docType, version, documentCount }: ConsentEntry) =>
  [
    consentDocTypeLabels[docType],
    documentCount > 0 ? `${documentCount} tài liệu` : null,
    `bản ${version}`,
  ]
    .filter(Boolean)
    .join(", ");

export function ConsentSection({ user, session }: AccountPageProps) {
  const { hasWithdrawnConsent, isRecreated, setupStep, status } = session;
  const history = useConsentHistory(user.id, isRecreated);
  const entries =
    history.status === "ready" ? groupConsentLogs(history.value) : [];
  const { withdrawConsent } = useAccountActions(user);
  const [isAsking, setIsAsking] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const showToast = useToast();
  const showError = useErrorToast();

  const withdraw = async () => {
    if (isSending) return;
    setIsSending(true);
    try {
      await withdrawConsent();
      if (history.status === "ready") history.reload();
      setIsAsking(false);
      showToast({ body: "Đã rút đồng ý" });
    } catch (error) {
      showError(error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      {history.status === "loading" && <Spinner label="Đang tải lịch sử" />}
      {history.status === "failed" && (
        <LoadError error={history.error} onRetry={history.retry} />
      )}
      {history.status !== "ready" ? null : entries.length === 0 ? (
        <Text as="p" display="block" color="secondary">
          Chưa có lần đồng ý nào được ghi lại.
        </Text>
      ) : (
        <dl className="consent-list">
          {entries.map((entry) => (
            <div key={entry.id}>
              <dt>{getEntryName(entry)}</dt>
              <dd>
                {consentActionLabels[entry.action]} ngày {entry.date}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {/* Nút đổi việc tại chỗ nên focus vẫn nằm trên cùng một nút. */}
      <div className="mt-4">
        {setupStep === "terms" ? (
          <>
            <Text as="p" display="block" className="mb-3">
              {hasWithdrawnConsent
                ? "Bạn đã rút đồng ý. Tải lên, vote, lưu, yêu cầu và báo cáo đang dừng."
                : "Điều khoản đã có bản mới, bạn chưa đồng ý với bản này."}
            </Text>
            {status !== "locked" && (
              <Button
                variant="primary"
                size="lg"
                label="Đồng ý lại"
                href="/onboarding?reason=terms&next=%2Fsettings"
              />
            )}
          </>
        ) : (
          <Button
            variant="caution"
            size="lg"
            label="Rút đồng ý"
            aria-haspopup="dialog"
            onClick={() => setIsAsking(true)}
          />
        )}
      </div>
      <ConfirmDialog
        isOpen={isAsking}
        onClose={() => setIsAsking(false)}
        title="Rút đồng ý?"
        confirmLabel="Rút đồng ý"
        cancelLabel="Giữ nguyên"
        isConfirming={isSending}
        onConfirm={() => void withdraw()}
      >
        <Text as="p">
          Bạn sẽ không tải lên, vote, lưu, gửi yêu cầu và báo cáo được nữa, cho
          tới khi đồng ý lại. Tìm, xem và tải tài liệu vẫn như cũ.
        </Text>
      </ConfirmDialog>
    </>
  );
}
