import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";
import { LoadError } from "@/components/load-error";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { useLoaded } from "@/components/use-loaded";
import {
  getRestorable,
  restoreDocument,
  type RestorableDocument,
} from "@/lib/admin-api";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { approveDocument } from "@/lib/session/document-changes";
import { useAdminData } from "./admin-context";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { useAdminTask } from "./use-admin-task";

function HiddenList() {
  const { mock, reloadSummary } = useAdminData();
  const list = useLoaded(
    useCallback(
      async (signal: AbortSignal): Promise<RestorableDocument[]> => {
        if (!mock) return getRestorable(signal);
        return mock.documents.filter(
          (doc) =>
            doc.status === "hidden" &&
            doc.approvedAt &&
            !mock.cases.some(
              (item) =>
                item.documentId === doc.id &&
                ["received", "hidden", "countered"].includes(item.status),
            ),
        );
      },
      [mock],
    ),
  );
  const dialog = useDialogTarget<RestorableDocument>();
  const toast = useToast();
  const router = useRouter();
  const { run, isBusy } = useAdminTask();
  if (list.status === "loading") return <Spinner label="Đang tải tài liệu" />;
  if (list.status === "failed")
    return <LoadError error={list.error} onRetry={list.retry} />;
  const refresh = () => {
    dialog.close();
    list.reload();
  };
  const restore = async () => {
    const doc = dialog.target;
    if (!doc) return;
    const done = await run(async () => {
      if (mock) approveDocument(doc.id, doc.approvedAt ?? undefined);
      else await restoreDocument(doc.id);
    }, refresh);
    if (!done) return;
    refresh();
    reloadSummary();
    if (!mock) router.refresh();
    toast({ body: "Đã khôi phục tài liệu." });
  };
  return (
    <>
      <Text as="p">
        Chỉ hiển thị tài liệu đã duyệt, đang ẩn và không có hồ sơ gỡ bỏ đang mở.
      </Text>
      {!list.value.length ? (
        <Text as="p">Không có tài liệu nào đủ điều kiện khôi phục.</Text>
      ) : (
        <ul className="admin-rows long-list">
          {list.value.map((doc) => (
            <li key={doc.id} className="py-3">
              <VStack gap={2}>
                <Text weight="semibold" wordBreak="break-word">
                  {stripSamplePrefix(doc.title)}
                </Text>
                <Text type="supporting">
                  {doc.course.code} · {doc.course.name} · Đăng ngày{" "}
                  {formatDate(doc.uploadedAt)}
                </Text>
                {doc.hiddenReason && (
                  <Text wordBreak="break-word">
                    Lý do ẩn — {doc.hiddenReason}
                  </Text>
                )}
                <Button
                  label="Khôi phục"
                  aria-label={`Khôi phục ${stripSamplePrefix(doc.title)}`}
                  size="lg"
                  onClick={() => dialog.open(doc)}
                />
              </VStack>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        title="Khôi phục tài liệu?"
        isOpen={dialog.isOpen}
        onClose={dialog.close}
        variant="primary"
        confirmLabel="Khôi phục"
        cancelLabel="Hủy"
        isConfirming={isBusy}
        onConfirm={restore}
      >
        <Text as="p" wordBreak="break-word">
          “{stripSamplePrefix(dialog.target?.title ?? "")}” sẽ hiển thị công
          khai trở lại và giữ ngày duyệt ban đầu.
        </Text>
      </ConfirmDialog>
    </>
  );
}

export function RestoreDocuments() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        label="Tài liệu đang ẩn"
        size="lg"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      />
      <AdminDialog
        title="Tài liệu đang ẩn"
        isOpen={open}
        onClose={() => setOpen(false)}
      >
        {open && <HiddenList />}
      </AdminDialog>
    </>
  );
}
