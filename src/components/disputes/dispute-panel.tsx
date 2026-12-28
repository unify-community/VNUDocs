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
import { canCounter } from "@/lib/takedown";
import { LoadError } from "@/components/load-error";
import { CounterForm } from "./counter-form";
import { useDispute, type DisputeView } from "./use-dispute";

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
function Reason({ details }: Pick<DisputeView, "details">) {
  if (typeof details !== "string") {
    return (
      <>
        <Text as="p" display="block" wordBreak="break-word">
          {stripSamplePrefix(details.reason)}
        </Text>
        <Heading level={3} className="dispute-subheading">
          Chứng cứ của bên yêu cầu
        </Heading>
        <EvidenceList items={details.evidence} />
      </>
    );
  }
  return (
    <Text as="p" display="block">
      {details}
    </Text>
  );
}

function Dispute({ id, isSample }: DisputeProps) {
  const loaded = useDispute(id);
  const statusRef = useRef<HTMLHeadingElement>(null);
  const [hasSent, setHasSent] = useState(false);
  useEffect(() => {
    // Biểu mẫu vừa biến mất, nên đưa focus tới câu báo kết quả.
    if (hasSent) statusRef.current?.focus();
  }, [hasSent]);

  if (loaded.status === "loading") return <DisputePanelFallback />;
  if (loaded.status === "failed") {
    return (
      <div className="account-card">
        <LoadError error={loaded.error} onRetry={loaded.retry} />
      </div>
    );
  }
  // Hồ sơ của người khác và hồ sơ không có thật đều là 404.
  if (loaded.value === null) notFound();
  const { dispute, title, details, now, sendCounter } = loaded.value;
  const status = getDisputeStatus(dispute, now);

  return (
    <>
      <Text as="p" display="block" type="large" className="dispute-document">
        {stripSamplePrefix(title)}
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
          <Reason details={details} />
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
        {canCounter(dispute, now) && (
          <CounterForm
            onSend={async (notice) => {
              await sendCounter(notice);
              setHasSent(true);
            }}
          />
        )}
      </div>
    </>
  );
}
