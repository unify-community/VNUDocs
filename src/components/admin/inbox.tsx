"use client";

import { useRef, useState, type Ref } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { useToast } from "@astryxdesign/core/Toast";
import { LoadMore } from "@/components/load-more";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import {
  FEEDBACK_NOTE_MAX,
  feedbackKindLabels,
  feedbackKinds,
  feedbackStatuses,
  feedbackStatusLabels,
  type AdminFeedback,
  type FeedbackChange,
  type FeedbackStatus,
} from "@/lib/feedback";
import { formatDateTime, stripSamplePrefix } from "@/lib/format";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { TrashIcon } from "@/themes/vnudocs/icons";
import { useInbox } from "./admin-data";
import { AdminHeader } from "./admin-frame";
import { focusSoon } from "./focus-soon";
import { ListLoading } from "./list-loading";
import { useAdminTask } from "./use-admin-task";

const statusTones: Record<FeedbackStatus, string | undefined> = {
  new: "urgent",
  read: "near",
  done: "live",
};
const ALL = "all";

/** Phải nằm trong Suspense. */
export function Inbox() {
  const search = useSearchParams();
  const status =
    feedbackStatuses.find((item) => item === search.get("status")) ?? null;
  const kind =
    feedbackKinds.find((item) => item === search.get("kind")) ?? null;
  const openId = search.get("letter");
  const { list, change, remove } = useInbox(openId, { status, kind });
  const { isBusy, run } = useAdminTask();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const showToast = useToast();
  const letters = list.items;
  const selected = letters.find(({ id }) => id === openId) ?? letters[0];

  const show = (
    next: { status?: string | null; kind?: string | null; letter?: string },
    mode: "push" | "replace" = "push",
  ) => writeSearch(buildSearch({ status, kind, letter: null, ...next }), mode);
  const focusHeading = () => focusSoon(() => headingRef.current);

  const save = async (letter: AdminFeedback, next: FeedbackChange) => {
    const isDone = await run(() => change(letter.id, next), list.reload);
    if (!isDone) return;
    // Thứ tự danh sách vừa đổi, nên giữ thư này trên URL.
    show({ letter: letter.id }, "replace");
    showToast({
      body:
        next.status === letter.status
          ? "Đã lưu ghi chú"
          : `Thư: ${feedbackStatusLabels[next.status].toLowerCase()}`,
    });
  };
  const erase = async () => {
    if (selected === undefined) return;
    const isDone = await run(() => remove(selected.id), list.reload);
    if (!isDone) return;
    setIsDeleting(false);
    show({}, "replace");
    showToast({ body: "Đã xóa thư" });
    focusHeading();
  };

  return (
    <>
      <AdminHeader title="Thư góp ý" />
      <div className="admin-tools">
        <SegmentedControl
          label="Trạng thái"
          size="lg"
          value={status ?? ALL}
          onChange={(value) => show({ status: value === ALL ? null : value })}
        >
          <SegmentedControlItem value={ALL} label="Tất cả" />
          {feedbackStatuses.map((item) => (
            <SegmentedControlItem
              key={item}
              value={item}
              label={feedbackStatusLabels[item]}
            />
          ))}
        </SegmentedControl>
        <div className="inbox-kind">
          <Selector
            label="Loại thư"
            isLabelHidden
            size="lg"
            width="100%"
            value={kind ?? ALL}
            onChange={(value: string) =>
              show({ kind: value === ALL ? null : value })
            }
            options={[
              { value: ALL, label: "Mọi loại thư" },
              ...feedbackKinds.map((item) => ({
                value: item,
                label: feedbackKindLabels[item],
              })),
            ]}
          />
        </div>
      </div>
      {list.isLoading || list.error !== null ? (
        <ListLoading
          error={list.isLoading ? null : list.error}
          onRetry={list.reload}
        />
      ) : selected === undefined ? (
        <div className="admin-card">
          <EmptyState
            headingLevel={2}
            title="Chưa có thư nào"
            description={
              status === null && kind === null
                ? "Người dùng gửi góp ý ở chân trang thì thư sẽ hiện ở đây."
                : "Không có thư nào khớp với bộ lọc này."
            }
          />
        </div>
      ) : (
        <div className="takedown-admin-grid">
          <nav aria-label="Danh sách thư">
            <ol className="admin-picks">
              {letters.map((letter) => (
                <li key={letter.id}>
                  <button
                    type="button"
                    aria-current={letter.id === selected.id || undefined}
                    onClick={() => {
                      show({ letter: letter.id });
                      focusHeading();
                    }}
                    className="admin-pick"
                  >
                    <span className="case-chips">
                      <span
                        data-tone={statusTones[letter.status]}
                        className="admin-chip"
                      >
                        {feedbackStatusLabels[letter.status]}
                      </span>
                      <span className="admin-chip">
                        {feedbackKindLabels[letter.kind]}
                      </span>
                    </span>
                    <span className="admin-pick-title inbox-preview">
                      {stripSamplePrefix(letter.message)}
                    </span>
                    <span className="admin-pick-detail">
                      {letter.sender.nickname ?? "Chưa đặt nickname"},{" "}
                      {formatDateTime(letter.createdAt)}
                      {letter.images.length > 0 &&
                        `, ${letter.images.length} ảnh`}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <LoadMore list={list} label="Xem thêm thư" />
          </nav>
          <Letter
            key={selected.id}
            letter={selected}
            headingRef={headingRef}
            isBusy={isBusy}
            onSave={(next) => void save(selected, next)}
            onDelete={() => setIsDeleting(true)}
          />
        </div>
      )}
      <ConfirmDialog
        isOpen={isDeleting}
        onClose={() => setIsDeleting(false)}
        title="Xóa hẳn thư này?"
        confirmLabel="Xóa thư"
        cancelLabel="Giữ lại"
        isConfirming={isBusy}
        onConfirm={() => void erase()}
      >
        <Text as="p">
          Thư và ảnh kèm theo sẽ mất hẳn, không khôi phục được.
        </Text>
      </ConfirmDialog>
    </>
  );
}

function Letter({
  letter,
  headingRef,
  isBusy,
  onSave,
  onDelete,
}: {
  letter: AdminFeedback;
  headingRef: Ref<HTMLHeadingElement>;
  isBusy: boolean;
  onSave: (change: FeedbackChange) => void;
  onDelete: () => void;
}) {
  const [note, setNote] = useState(letter.note ?? "");
  const { sender, images, page, status } = letter;
  const school = sender.school as School | null;
  const facts = [
    ["Người gửi", sender.nickname ?? "Chưa đặt nickname"],
    ["Trường", school === null ? "Chưa chọn" : schoolLabels[school]],
    ["Gửi lúc", formatDateTime(letter.createdAt)],
    ["Trang đang mở", page ?? "Không rõ"],
    ...(letter.handledAt === null
      ? []
      : [
          [
            "Xử lý gần nhất",
            `${letter.handlerNickname ?? "Tài khoản đã xóa"}, ${formatDateTime(letter.handledAt)}`,
          ],
        ]),
  ];
  return (
    <div className="case-main">
      <article className="admin-card">
        <span className="case-chips">
          <span data-tone={statusTones[status]} className="admin-chip">
            {feedbackStatusLabels[status]}
          </span>
        </span>
        <Heading
          ref={headingRef}
          level={2}
          tabIndex={-1}
          className="admin-document-title"
        >
          {feedbackKindLabels[letter.kind]}
        </Heading>
        <p className="feedback-message">{stripSamplePrefix(letter.message)}</p>
        {images.length > 0 && (
          <ul aria-label="Ảnh kèm theo" className="feedback-images">
            {images.map(({ id, url }, index) => (
              <li key={id}>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`Mở ảnh ${index + 1} ở thẻ mới`}
                  style={{ backgroundImage: `url("${url}")` }}
                />
              </li>
            ))}
          </ul>
        )}
        <dl className="fact-list">
          {facts.map(([term, detail]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </article>
      <section aria-label="Xử lý thư" className="admin-card">
        <TextArea
          label="Ghi chú nội bộ"
          description="Chỉ quản trị viên thấy."
          rows={3}
          maxLength={FEEDBACK_NOTE_MAX}
          value={note}
          onChange={setNote}
        />
        <div className="feedback-actions">
          {feedbackStatuses
            .filter((item) => item !== status)
            .toReversed()
            .map((item, index) => (
              <Button
                key={item}
                size="lg"
                variant={index === 0 ? "primary" : "secondary"}
                label={
                  item === "done"
                    ? "Đánh dấu đã xong"
                    : item === "read"
                      ? "Đánh dấu đang xem"
                      : "Để lại chưa đọc"
                }
                isDisabled={isBusy}
                onClick={() => onSave({ status: item, note: note.trim() })}
              />
            ))}
          {note.trim() !== (letter.note ?? "") && (
            <Button
              size="lg"
              label="Lưu ghi chú"
              isDisabled={isBusy}
              onClick={() => onSave({ status, note: note.trim() })}
            />
          )}
          <Button
            size="lg"
            variant="ghost"
            label="Xóa thư"
            icon={<TrashIcon className="size-5" />}
            isDisabled={isBusy}
            onClick={onDelete}
          />
        </div>
      </section>
    </div>
  );
}
