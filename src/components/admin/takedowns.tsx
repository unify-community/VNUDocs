"use client";

import { useRef } from "react";
import { useSearchParams } from "next/navigation";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { compareCases, getCaseUrgency } from "@/lib/admin-queue";
import { formatDate } from "@/lib/format";
import {
  reportReasonLabels,
  reportStatusLabels,
  takedownStatusLabels,
} from "@/lib/labels";
import { setReportStatus } from "@/lib/session/admin-changes";
import {
  mockNow,
  openUrgentCase,
  performAction,
  type TakedownCase,
} from "@/lib/session/takedown-store";
import { needsRejectionReason, type TakedownAction } from "@/lib/takedown";
import type { Report, ReportStatus } from "@/lib/types";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { getActionCopy } from "./action-copy";
import { useAdminData } from "./admin-data";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { CaseDetail } from "./case-detail";
import { CounterRejectionForm } from "./counter-rejection-form";
import { focusSoon } from "./focus-soon";
import { ReportDetail } from "./report-detail";

const REPORTS_TAB = "reports";

const showCase = (id: string, mode: "push" | "replace") =>
  writeSearch(buildSearch({ case: id }), mode);
const showReport = (id: string, mode: "push" | "replace") =>
  writeSearch(buildSearch({ tab: REPORTS_TAB, report: id }), mode);

/** Phải nằm trong Suspense. */
export function Takedowns() {
  const data = useAdminData();
  const { openCases, openReports, getDocumentTitle } = data;
  const search = useSearchParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const showToast = useToast();
  const dialog = useDialogTarget<{
    item: TakedownCase;
    action: TakedownAction;
  }>();
  const focusHeading = () => focusSoon(() => headingRef.current);

  const isReports = search.get("tab") === REPORTS_TAB;
  const cases = data.cases.toSorted((a, b) => compareCases(a, b, mockNow));
  // Báo cáo mới đứng trước, trong đó báo cáo gửi trước đứng đầu.
  const reports = [
    ...openReports.toSorted(
      (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
    ),
    ...data.reports.filter(({ status }) => status !== "open"),
  ];
  const selectedCase =
    cases.find(({ id }) => id === search.get("case")) ?? cases[0];
  const selectedReport =
    reports.find(({ id }) => id === search.get("report")) ?? reports[0];

  const runAction = (
    item: TakedownCase,
    action: TakedownAction,
    reason?: string,
  ) => {
    performAction(item, action, reason);
    // Thứ tự danh sách vừa đổi, nên giữ hồ sơ này trên URL.
    showCase(item.id, "replace");
    showToast({ body: getActionCopy(action, item).done });
    focusHeading();
  };

  const changeReport = (report: Report, status: ReportStatus) => {
    setReportStatus(report.id, status);
    showReport(report.id, "replace");
    showToast({ body: `Báo cáo: ${reportStatusLabels[status].toLowerCase()}` });
    focusHeading();
  };

  const escalate = (report: Report) => {
    const caseId = openUrgentCase(report);
    setReportStatus(report.id, "resolved");
    showCase(caseId, "push");
    showToast({ body: "Đã mở hồ sơ khẩn cấp" });
    focusHeading();
  };

  const picks = isReports
    ? reports.map((report) => ({
        id: report.id,
        isSelected: report.id === selectedReport?.id,
        title: getDocumentTitle(report.documentId),
        chips: [
          { label: reportStatusLabels[report.status], tone: undefined },
          { label: reportReasonLabels[report.reason], tone: undefined },
        ],
        detail: `Gửi ${formatDate(report.createdAt)}`,
        show: () => showReport(report.id, "push"),
      }))
    : cases.map((item) => {
        const urgency = getCaseUrgency(item, mockNow);
        return {
          id: item.id,
          isSelected: item.id === selectedCase?.id,
          title: getDocumentTitle(item.documentId),
          chips: [
            urgency ?? {
              label: takedownStatusLabels[item.status],
              tone: undefined,
            },
            {
              label: item.track === "A" ? "Khẩn cấp" : "Bản quyền",
              tone: undefined,
            },
          ],
          detail: `Nhận ${formatDate(item.receivedAt)}`,
          show: () => showCase(item.id, "push"),
        };
      });
  const isRejectingCounter =
    dialog.target !== null &&
    needsRejectionReason(dialog.target.item, dialog.target.action);
  const confirm =
    dialog.target === null
      ? null
      : getActionCopy(dialog.target.action, dialog.target.item);

  return (
    <>
      <AdminHeader title="Gỡ bỏ và báo cáo" />
      <SegmentedControl
        label="Loại việc"
        size="lg"
        value={isReports ? REPORTS_TAB : "cases"}
        onChange={(value) =>
          writeSearch(
            buildSearch({ tab: value === REPORTS_TAB ? REPORTS_TAB : null }),
            "push",
          )
        }
      >
        <SegmentedControlItem
          value="cases"
          label={`Yêu cầu gỡ bỏ ${openCases.length}`}
        />
        <SegmentedControlItem
          value={REPORTS_TAB}
          label={`Báo cáo ${openReports.length}`}
        />
      </SegmentedControl>
      {picks.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            headingLevel={2}
            title={isReports ? "Chưa có báo cáo nào" : "Chưa có yêu cầu nào"}
            description="Việc mới gửi sẽ hiện ở đây."
          />
        </div>
      ) : (
        <div className="takedown-admin-grid">
          <nav aria-label={isReports ? "Báo cáo" : "Yêu cầu gỡ bỏ"}>
            <Text as="p" display="block" className="admin-list-note">
              {isReports
                ? `${openReports.length} đang mở trong ${reports.length} báo cáo`
                : `${openCases.length} đang mở trong ${cases.length} hồ sơ`}
            </Text>
            <ol className="admin-picks">
              {picks.map(({ id, isSelected, title, chips, detail, show }) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={isSelected || undefined}
                    onClick={() => {
                      show();
                      focusHeading();
                    }}
                    className="admin-pick"
                  >
                    <span className="case-chips">
                      {chips.map(({ label, tone }) => (
                        <span
                          key={label}
                          data-tone={tone}
                          className="admin-chip"
                        >
                          {label}
                        </span>
                      ))}
                    </span>
                    <span className="admin-pick-title">{title}</span>
                    <span className="admin-pick-detail">{detail}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          {isReports
            ? selectedReport !== undefined && (
                <ReportDetail
                  key={selectedReport.id}
                  report={selectedReport}
                  headingRef={headingRef}
                  onStatus={(status) => changeReport(selectedReport, status)}
                  onEscalate={() => escalate(selectedReport)}
                  onOpenCase={(id) => {
                    showCase(id, "push");
                    focusHeading();
                  }}
                />
              )
            : selectedCase !== undefined && (
                <CaseDetail
                  key={selectedCase.id}
                  item={selectedCase}
                  headingRef={headingRef}
                  onAction={(action) => {
                    if (getActionCopy(action, selectedCase).confirm) {
                      dialog.open({ item: selectedCase, action });
                    } else runAction(selectedCase, action);
                  }}
                />
              )}
        </div>
      )}
      <AdminDialog
        title="Gỡ hẳn dù đã có phản đối?"
        isOpen={dialog.isOpen && isRejectingCounter}
        onClose={dialog.close}
      >
        <CounterRejectionForm
          key={dialog.attempt}
          onCancel={dialog.close}
          onReject={(reason) => {
            dialog.close();
            if (dialog.target !== null) {
              runAction(dialog.target.item, dialog.target.action, reason);
            }
          }}
        />
      </AdminDialog>
      <ConfirmDialog
        isOpen={dialog.isOpen && !isRejectingCounter}
        onClose={dialog.close}
        title={confirm?.confirm?.title ?? ""}
        confirmLabel={confirm?.label ?? ""}
        cancelLabel="Hủy"
        variant={confirm?.variant}
        onConfirm={() => {
          dialog.close();
          if (dialog.target !== null) {
            runAction(dialog.target.item, dialog.target.action);
          }
        }}
      >
        <Text as="p">{confirm?.confirm?.body}</Text>
      </ConfirmDialog>
    </>
  );
}
