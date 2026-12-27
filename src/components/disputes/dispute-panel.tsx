"use client";

import { useEffect, useRef, useState } from "react";
import { notFound } from "next/navigation";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { RequireAccount } from "@/components/account/require-account";
import { LoadingCopy } from "@/components/loading-copy";
import { EvidenceList } from "@/components/takedown/evidence-list";
import { TakedownTimeline } from "@/components/takedown/timeline";
import { getDisputeStatus } from "@/lib/dispute-status";
import { stripSamplePrefix } from "@/lib/format";
import { useOwnDispute } from "@/lib/session/own-documents";
import {
  getSourceReportId,
  mockNow,
  sendCounter,
} from "@/lib/session/takedown-store";
import { canCounter } from "@/lib/takedown";
import { CounterForm } from "./counter-form";

export function DisputePanelFallback() {
  return (
    <LoadingCopy>
      <div className="dispute-grid">
        <div className="account-card takedown-loading" />
      </div>
    </LoadingCopy>
  );
}

interface DisputeProps {
  id: string;
  isSample: boolean;
}

/** Phải nằm trong Suspense. */
export function DisputePanel(props: DisputeProps) {
  return (
    <RequireAccount fallback={<DisputePanelFallback />}>
      {() => <Dispute {...props} />}
    </RequireAccount>
  );
}

/** Lý do trong hồ sơ, hoặc câu nói rõ vì sao không có nội dung để hiện. */
function Reason({ dispute }: Pick<Found, "dispute">) {
  const { id, details } = dispute;
  if (details !== null) {
    return (
      <>
        <Text as="p" display="block" wordBreak="break-word">
          {stripSamplePrefix(details.reason)}
        </Text>
        <Heading level={3} className="dispute-subheading">
          Chứng cứ của bên yêu cầu
        </Heading>
        <EvidenceList files={details.evidence} />
      </>
    );
  }
  return (
    <Text as="p" display="block">
      {getSourceReportId(id) === null
        ? "Bản xem thử không lưu nội dung và chứng cứ của hồ sơ mới gửi."
        : "Ban quản trị mở hồ sơ này từ một báo cáo vi phạm khẩn cấp."}
    </Text>
  );
}

type Found = NonNullable<ReturnType<typeof useOwnDispute>>;

function Dispute({ id, isSample }: DisputeProps) {
  const found = useOwnDispute(id);
  const statusRef = useRef<HTMLHeadingElement>(null);
  const [hasSent, setHasSent] = useState(false);
  useEffect(() => {
    // Biểu mẫu vừa biến mất, nên đưa focus tới câu báo kết quả.
    if (hasSent) statusRef.current?.focus();
  }, [hasSent]);

  // Hồ sơ của người khác và hồ sơ không có thật đều là 404.
  if (found === null) notFound();
  const { dispute, document } = found;
  const status = getDisputeStatus(dispute, mockNow);

  return (
    <>
      <Text as="p" display="block" type="large" className="dispute-document">
        {stripSamplePrefix(document.title)}
      </Text>
      <div className="dispute-grid">
        <section
          aria-labelledby="dispute-reason"
          className="account-card dispute-reason"
        >
          <Heading level={2} id="dispute-reason" className="takedown-heading">
            {dispute.hiddenAt === null
              ? "Nội dung yêu cầu gỡ bỏ"
              : "Vì sao tài liệu bị ẩn"}
          </Heading>
          <Reason dispute={dispute} />
        </section>
        <div className="dispute-side">
          <section
            data-urgent={status.isUrgent || undefined}
            className="dispute-status"
          >
            <Heading
              ref={statusRef}
              level={2}
              tabIndex={-1}
              className="takedown-heading outline-none"
            >
              {status.title}
            </Heading>
            <p>{status.detail}</p>
          </section>
          <section className="account-card">
            <Heading level={2} className="dispute-subheading">
              Tiến trình
            </Heading>
            <TakedownTimeline record={dispute} />
          </section>
          <Text as="p" display="block" color="secondary">
            {dispute.resolvedAt === null &&
              "Bạn chưa xóa được tài liệu khi đang tranh chấp. "}
            {isSample && "Dữ liệu mẫu."}
          </Text>
        </div>
        {canCounter(dispute, mockNow) && (
          <CounterForm
            onSend={() => {
              sendCounter(dispute);
              setHasSent(true);
            }}
          />
        )}
      </div>
    </>
  );
}
