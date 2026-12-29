"use client";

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
