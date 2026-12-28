"use client";

import type { Ref } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { isUrgentReason } from "@/lib/admin-forms";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import {
  deletedUserLabel,
  reportReasonLabels,
  reportStatusLabels,
} from "@/lib/labels";
import { getSourceReportId } from "@/lib/session/takedown-store";
import type { Report, ReportStatus } from "@/lib/types";
import { useAdminData } from "./admin-data";
import { DocumentLink } from "./case-detail";

export function ReportDetail({
  report,
  headingRef,
  onStatus,
  onEscalate,
  onOpenCase,
}: {
  report: Report;
  headingRef: Ref<HTMLHeadingElement>;
  onStatus: (status: ReportStatus) => void;
  onEscalate: () => void;
  onOpenCase: (caseId: string) => void;
}) {
  const { cases, getDocumentTitle, getUser } = useAdminData();
  const isOpen = report.status === "open";
  const openedCase = cases.find(
    ({ id }) => getSourceReportId(id) === report.id,
  );

  return (
    <div className="case-detail">
      <section className="admin-card">
        <Heading
          ref={headingRef}
          level={2}
          tabIndex={-1}
          className="admin-document-title outline-none"
        >
          {getDocumentTitle(report.documentId)}
        </Heading>
        <p className="case-chips">
          <span className="admin-chip">
            {reportStatusLabels[report.status]}
          </span>
        </p>
        <dl className="fact-list">
          <div>
            <dt>Lý do</dt>
            <dd>{reportReasonLabels[report.reason]}</dd>
          </div>
          <div>
            <dt>Người báo cáo</dt>
            <dd>{getUser(report.reporterId)?.nickname ?? deletedUserLabel}</dd>
          </div>
          <div>
            <dt>Ngày gửi</dt>
            <dd>{formatDate(report.createdAt)}</dd>
          </div>
        </dl>
        <Heading level={3} className="admin-card-title">
          Mô tả
        </Heading>
        <Text as="p" display="block" wordBreak="break-word">
          {stripSamplePrefix(report.details) ||
            "Người báo cáo không viết thêm."}
        </Text>
        <DocumentLink documentId={report.documentId} />
      </section>
      <section aria-label="Xử lý báo cáo" className="admin-card case-actions">
        {isOpen ? (
          <>
            {isUrgentReason(report.reason) && openedCase === undefined && (
              <>
                <Button
                  size="lg"
                  variant="primary"
                  label="Chuyển thành hồ sơ khẩn cấp"
                  onClick={onEscalate}
                />
                <Text as="p" display="block">
                  Báo cáo được đánh dấu đã xử lý và một hồ sơ luồng A được mở.
                </Text>
              </>
            )}
            <Button
              size="lg"
              label="Đánh dấu đã xử lý"
              onClick={() => onStatus("resolved")}
            />
            <Button
              size="lg"
              label="Bỏ qua báo cáo"
              onClick={() => onStatus("dismissed")}
            />
          </>
        ) : (
          <Button
            size="lg"
            label="Mở lại báo cáo"
            onClick={() => onStatus("open")}
          />
        )}
        {openedCase !== undefined && (
          <Button
            size="lg"
            label="Xem hồ sơ khẩn cấp"
            onClick={() => onOpenCase(openedCase.id)}
          />
        )}
      </section>
    </div>
  );
}
