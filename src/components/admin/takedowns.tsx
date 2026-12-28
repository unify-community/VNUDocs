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
import { LoadMore } from "@/components/load-more";
import { getCaseUrgency } from "@/lib/admin-queue";
import { formatDate } from "@/lib/format";
import {
  reportReasonLabels,
  reportStatusLabels,
  takedownStatusLabels,
} from "@/lib/labels";
import { needsRejectionReason, type TakedownAction } from "@/lib/takedown";
import type { ReportStatus } from "@/lib/types";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { getActionCopy } from "./action-copy";
import { useAdminData } from "./admin-context";
import { useAdminCases, useAdminReports } from "./admin-data";
import type { AdminCase, AdminReport } from "./admin-types";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { CaseDetail } from "./case-detail";
import { CounterRejectionForm } from "./counter-rejection-form";
import { focusSoon } from "./focus-soon";
import { ListLoading } from "./list-loading";
import { ReportDetail } from "./report-detail";
import { useAdminTask } from "./use-admin-task";

const REPORTS_TAB = "reports";

const showCase = (id: string, mode: "push" | "replace") =>
  writeSearch(buildSearch({ case: id }), mode);
const showReport = (id: string, mode: "push" | "replace") =>
  writeSearch(buildSearch({ tab: REPORTS_TAB, report: id }), mode);

/** Phải nằm trong Suspense. */
export function Takedowns() {
  const { now, summary, reloadSummary } = useAdminData();
  const search = useSearchParams();
  const { list: caseList, act } = useAdminCases(search.get("case"));
  const reportData = useAdminReports(search.get("report"));
  const { isBusy, run } = useAdminTask();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const showToast = useToast();
  const dialog = useDialogTarget<{
    item: AdminCase;
    action: TakedownAction;
    isNotified: boolean;
  }>();
  const focusHeading = () => focusSoon(() => headingRef.current);

  const isReports = search.get("tab") === REPORTS_TAB;
  const list = isReports ? reportData.list : caseList;
  const cases = caseList.items;
  const reports = reportData.list.items;
  const counts = summary.status === "ready" ? summary.value : null;
  const toLabel = (name: string, count?: number) =>
    count === undefined ? name : `${name} ${count}`;
  /** Tổng số chỉ biết chắc khi đã đọc hết. */
  const total = `${list.items.length}${list.hasMore ? "+" : ""}`;
  const selectedCase =
    cases.find(({ id }) => id === search.get("case")) ?? cases[0];
  const selectedReport =
    reports.find(({ id }) => id === search.get("report")) ?? reports[0];

  const reloadAll = () => {
    dialog.close();
    list.reload();
    reloadSummary();
  };

  const runAction = async (
    {
      item,
      action,
      isNotified,
    }: { item: AdminCase; action: TakedownAction; isNotified: boolean },
    reason?: string,
  ) => {
    const isDone = await run(
      () => act(item, action, { reason, isNotified }),
      reloadAll,
    );
    if (!isDone) return;
    dialog.close();
    // Thứ tự danh sách vừa đổi, nên giữ hồ sơ này trên URL.
    showCase(item.id, "replace");
    showToast({ body: getActionCopy(action, item).done });
    focusHeading();
  };

  const changeReport = async (report: AdminReport, status: ReportStatus) => {
    const isDone = await run(
      () => reportData.setStatus(report.id, status),
      reloadAll,
    );
    if (!isDone) return;
    showReport(report.id, "replace");
    showToast({ body: `Báo cáo: ${reportStatusLabels[status].toLowerCase()}` });
    focusHeading();
  };

  const escalate = async (report: AdminReport) => {
    let caseId = "";
    const isDone = await run(async () => {
      caseId = await reportData.escalate(report);
    }, reloadAll);
    if (!isDone) return;
    showCase(caseId, "push");
    showToast({ body: "Đã mở hồ sơ khẩn cấp" });
    focusHeading();
  };

  const picks = isReports
    ? reports.map((report) => ({
        id: report.id,
        isSelected: report.id === selectedReport?.id,
        title: report.title,
        chips: [
          { label: reportStatusLabels[report.status], tone: undefined },
          { label: reportReasonLabels[report.reason], tone: undefined },
        ],
        detail: `Gửi ${formatDate(report.createdAt)}`,
        show: () => showReport(report.id, "push"),
      }))
    : cases.map((item) => {
        const urgency = getCaseUrgency(item, now);
        return {
          id: item.id,
          isSelected: item.id === selectedCase?.id,
          title: item.title,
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
          label={toLabel("Yêu cầu gỡ bỏ", counts?.caseCount)}
        />
        <SegmentedControlItem
          value={REPORTS_TAB}
          label={toLabel("Báo cáo", counts?.reportCount)}
        />
      </SegmentedControl>
      {list.isLoading || list.error !== null ? (
        <ListLoading
          error={list.isLoading ? null : list.error}
          onRetry={list.reload}
        />
      ) : picks.length === 0 ? (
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
              {counts !== null &&
                (isReports
                  ? `${counts.reportCount} đang mở trong ${total} báo cáo`
                  : `${counts.caseCount} đang mở trong ${total} hồ sơ`)}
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
            <LoadMore
              list={list}
              label={isReports ? "Xem thêm báo cáo" : "Xem thêm hồ sơ"}
            />
          </nav>
          {isReports
            ? selectedReport !== undefined && (
                <ReportDetail
                  key={selectedReport.id}
                  report={selectedReport}
                  headingRef={headingRef}
                  isBusy={isBusy}
                  canReopen={reportData.canReopen}
                  onStatus={(status) =>
                    void changeReport(selectedReport, status)
                  }
                  onEscalate={() => void escalate(selectedReport)}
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
                  isBusy={isBusy}
                  onAction={(action, isNotified) => {
                    const target = { item: selectedCase, action, isNotified };
                    if (getActionCopy(action, selectedCase).confirm) {
                      dialog.open(target);
                    } else void runAction(target);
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
          isPending={isBusy}
          onCancel={dialog.close}
          onReject={(reason) => {
            if (dialog.target !== null) void runAction(dialog.target, reason);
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
        isConfirming={isBusy}
        onConfirm={() => {
          if (dialog.target !== null) void runAction(dialog.target);
        }}
      >
        <Text as="p">{confirm?.confirm?.body}</Text>
      </ConfirmDialog>
    </>
  );
}
