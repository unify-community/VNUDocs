"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { EmptyShelf } from "@/components/empty-shelf";
import { LoadError } from "@/components/load-error";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { formatDateTime, stripSamplePrefix } from "@/lib/format";
import {
  announcementCategoryLabels,
  announcementStateLabels,
  getAnnouncementState,
  type AdminAnnouncement,
  type AnnouncementState,
} from "@/lib/notices";
import { useAdminAnnouncements } from "./admin-data";
import { useAdminData } from "./admin-context";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { AnnouncementForm } from "./announcement-form";
import { ListLoading } from "./list-loading";
import { useAdminTask } from "./use-admin-task";

const stateTones: Record<AnnouncementState, string | undefined> = {
  draft: undefined,
  scheduled: "near",
  live: "live",
  expired: undefined,
};

function getTimeNote(
  { publishedAt, expiresAt, updatedAt }: AdminAnnouncement,
  state: AnnouncementState,
): string {
  switch (state) {
    case "draft":
      return `Sửa lần cuối ${formatDateTime(updatedAt)}`;
    case "scheduled":
      return `Đăng lúc ${formatDateTime(publishedAt!)}`;
    case "expired":
      return `Ngừng hiện từ ${formatDateTime(expiresAt!)}`;
    case "live":
      return expiresAt === null
        ? `Đăng ${formatDateTime(publishedAt!)}`
        : `Đăng ${formatDateTime(publishedAt!)}, hiện tới ${formatDateTime(expiresAt)}`;
  }
}

export function AdminAnnouncements() {
  const { list, save, remove } = useAdminAnnouncements();
  const { now, isSample } = useAdminData();
  // Giờ lúc mở trang đã cũ khi viết lâu, nên lấy lại mỗi lần mở biểu mẫu.
  const [openedAt, setOpenedAt] = useState(now);
  const { isBusy, run } = useAdminTask();
  const showToast = useToast();
  const [progress, setProgress] = useState<number | null>(null);
  const editor = useDialogTarget<{ item: AdminAnnouncement | null }>();
  const removal = useDialogTarget<AdminAnnouncement>();
  const reload = () => {
    if (list.status === "ready") list.reload();
  };
  const edit = (item: AdminAnnouncement | null) => {
    if (!isSample) setOpenedAt(new Date().toISOString());
    editor.open({ item });
  };

  return (
    <>
      <AdminHeader title="Thông báo" />
      <div className="admin-tools">
        <Text as="p" display="block" className="announcement-intro">
          Thông báo ở đây hiện cho mọi người trong bảng thông báo, kể cả khách.
        </Text>
        <Button
          variant="primary"
          size="lg"
          label="Viết thông báo"
          aria-haspopup="dialog"
          onClick={() => edit(null)}
        />
      </div>
      {list.status === "failed" ? (
        <LoadError error={list.error} onRetry={list.retry} />
      ) : list.status === "loading" ? (
        <ListLoading error={null} onRetry={reload} />
      ) : list.value.length === 0 ? (
        <EmptyShelf
          isCard
          title="Chưa có thông báo nào"
          description="Viết thông báo đầu tiên để mọi người biết web có gì mới."
        />
      ) : (
        <ul className="admin-card">
          {list.value.map((item) => {
            const state = getAnnouncementState(item, now);
            const title = stripSamplePrefix(item.title);
            const cover = item.media.find(({ kind }) => kind === "image");
            return (
              <li key={item.id} className="admin-row announcement-row">
                <span
                  data-category={item.category}
                  className="announcement-thumb"
                  style={cover && { backgroundImage: `url("${cover.url}")` }}
                />
                <div className="min-w-0">
                  <div className="case-chips">
                    <span className="admin-chip" data-tone={stateTones[state]}>
                      {announcementStateLabels[state]}
                    </span>
                    <span className="admin-chip">
                      {announcementCategoryLabels[item.category]}
                    </span>
                    {item.isPinned && <span className="admin-chip">Ghim</span>}
                    {item.media[0]?.kind === "video" && (
                      <span className="admin-chip">Có video</span>
                    )}
                  </div>
                  <Heading level={2} className="admin-card-title mt-2">
                    {title}
                  </Heading>
                  <Text as="p" display="block" color="secondary">
                    {getTimeNote(item, state)}
                  </Text>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="lg"
                    label="Sửa"
                    aria-label={`Sửa thông báo ${title}`}
                    aria-haspopup="dialog"
                    onClick={() => edit(item)}
                  />
                  <Button
                    variant="ghost"
                    size="lg"
                    label="Xóa"
                    aria-label={`Xóa thông báo ${title}`}
                    aria-haspopup="dialog"
                    onClick={() => removal.open(item)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <AdminDialog
        title={
          editor.target?.item === null ? "Viết thông báo" : "Sửa thông báo"
        }
        width="66rem"
        isOpen={editor.isOpen}
        onClose={() => {
          if (!isBusy) editor.close();
        }}
      >
        {editor.target !== null && (
          <AnnouncementForm
            key={editor.attempt}
            item={editor.target.item}
            now={openedAt}
            isPending={isBusy}
            progress={progress}
            onCancel={editor.close}
            onSave={async (draft) => {
              const item = editor.target?.item ?? null;
              const isDone = await run(
                () => save(item, draft, setProgress),
                reload,
              );
              setProgress(null);
              if (!isDone) return;
              editor.close();
              showToast({
                body:
                  draft.timing === "draft"
                    ? "Đã lưu bản nháp"
                    : draft.timing === "scheduled"
                      ? "Đã hẹn giờ đăng"
                      : "Đã đăng. Mọi người thấy sau khoảng một phút.",
              });
            }}
          />
        )}
      </AdminDialog>
      <ConfirmDialog
        isOpen={removal.isOpen}
        onClose={removal.close}
        title="Xóa thông báo này?"
        confirmLabel="Xóa thông báo"
        cancelLabel="Giữ lại"
        isConfirming={isBusy}
        onConfirm={async () => {
          const item = removal.target;
          if (item === null) return;
          if (!(await run(() => remove(item.id), reload))) return;
          removal.close();
          showToast({ body: "Đã xóa thông báo" });
        }}
      >
        <Text as="p">
          {removal.target && `"${stripSamplePrefix(removal.target.title)}" `}
          biến mất khỏi bảng của mọi người, ảnh và video đi kèm cũng bị xóa,
          không lấy lại được.
        </Text>
      </ConfirmDialog>
    </>
  );
}
