"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@astryxdesign/core/Toast";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { useErrorToast } from "@/components/use-error-toast";
import { withdrawConsent } from "@/lib/client-api";
import { isMockMode } from "@/lib/session/mock-mode";
import {
  saveProfile,
  withdrawConsent as withdrawMock,
} from "@/lib/session/account-setup";
import { Button } from "@astryxdesign/core/Button";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import type { AccountPageProps } from "@/components/account/require-account";
import { groupConsentLogs, type ConsentEntry } from "@/lib/consent-history";
import { consentActionLabels, consentDocTypeLabels } from "@/lib/labels";
import { LoadError } from "@/components/load-error";
import { useConsentHistory } from "@/lib/session/account-actions";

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
  const router = useRouter();
  const toast = useToast();
  const showError = useErrorToast();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  async function withdraw() {
    if (busy) return;
    setBusy(true);
    try {
      if (isMockMode) {
        const { nickname, faculty, school, cohort, nicknameUnlockAt } = user;
        saveProfile(user.id, {
          nickname,
          faculty,
          school,
          cohort,
          nicknameUnlockAt,
          showOnLeaderboard: false,
        });
        withdrawMock(user.id);
      } else {
        await withdrawConsent();
        await session.refresh();
        router.refresh();
      }
      if (history.status === "ready") history.reload();
      setAsking(false);
      toast({ body: "Đã rút lại sự đồng ý và ẩn danh tính công khai." });
    } catch (error) {
      showError(error);
    } finally {
      setBusy(false);
    }
  }
  const entries =
    history.status === "ready" ? groupConsentLogs(history.value) : [];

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
      {!hasWithdrawnConsent && setupStep !== "profile" && (
        <Button
          className="mt-4"
          size="lg"
          label="Rút lại sự đồng ý"
          aria-haspopup="dialog"
          onClick={() => setAsking(true)}
        />
      )}
      <ConfirmDialog
        isOpen={asking}
        onClose={() => setAsking(false)}
        title="Rút lại sự đồng ý?"
        confirmLabel="Rút đồng ý"
        cancelLabel="Hủy"
        isConfirming={busy}
        onConfirm={withdraw}
      >
        <Text as="p">
          Danh tính của bạn sẽ được ẩn trên tài liệu và bảng xếp hạng. Bạn vẫn
          giữ tài khoản nhưng cần đồng ý lại trước khi tải lên, bình chọn, lưu,
          yêu cầu hoặc báo cáo tài liệu.
        </Text>
      </ConfirmDialog>
      {setupStep === "terms" && (
        <div className="mt-4">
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
        </div>
      )}
    </>
  );
}
