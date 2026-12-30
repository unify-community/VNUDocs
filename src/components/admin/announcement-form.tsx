"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { DateTimeInput } from "@astryxdesign/core/DateTimeInput";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { focusField } from "@/components/focus-field";
import {
  NoticeDetail,
  toAnnouncementView,
} from "@/components/notices/notice-detail";
import { DialogActions } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import {
  announcementCategories,
  announcementCategoryLabels,
  announcementFields,
  BODY_MAX,
  fromVietnamInput,
  getAnnouncementErrors,
  isNoticeLink,
  toAnnouncementDraft,
  type AdminAnnouncement,
  type AnnouncementDraft,
} from "@/lib/notices";
import type { IsoDateTime } from "@/lib/types";
import { MediaField } from "./media-field";

type DateTimeValue = Parameters<typeof DateTimeInput>[0]["value"];

const submitLabels: Record<AnnouncementDraft["timing"], string> = {
  live: "Đăng thông báo",
  scheduled: "Hẹn giờ đăng",
  draft: "Lưu bản nháp",
};

/** Bản xem trước dùng đúng phần chi tiết mà người dùng sẽ thấy. */
function Preview({
  draft,
  item,
  now,
}: {
  draft: AnnouncementDraft;
  item: AdminAnnouncement | null;
  now: IsoDateTime;
}) {
  const { linkLabel, linkUrl, publishAt } = draft;
  const hasLink = linkLabel.trim() !== "" && isNoticeLink(linkUrl.trim());
  return (
    <aside aria-label="Xem trước" className="notice-preview">
      <Text as="p" display="block" weight="semibold">
        Xem trước
      </Text>
      <div inert className="notice-preview-page">
        <NoticeDetail
          view={toAnnouncementView({
            id: item?.id ?? "moi",
            title: draft.title.trim() || "Tiêu đề thông báo",
            body: draft.body.trim() || "Nội dung thông báo hiện ở đây.",
            category: draft.category,
            media: draft.media,
            linkLabel: hasLink ? linkLabel.trim() : null,
            linkUrl: hasLink ? linkUrl.trim() : null,
            isPinned: draft.isPinned,
            publishedAt:
              draft.timing === "scheduled" && publishAt !== ""
                ? fromVietnamInput(publishAt)
                : (item?.publishedAt ?? now),
          })}
        />
      </div>
    </aside>
  );
}

export function AnnouncementForm({
  item,
  now,
  isPending,
  progress,
  onSave,
  onCancel,
}: {
  /** null khi viết thông báo mới. */
  item: AdminAnnouncement | null;
  now: IsoDateTime;
  isPending: boolean;
  /** Phần tệp đã tải lên, từ 0 tới 1. null khi không có gì để tải. */
  progress: number | null;
  onSave: (draft: AnnouncementDraft) => void;
  onCancel: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() => toAnnouncementDraft(item, now));
  const [wasLive] = useState(() => item !== null && draft.timing === "live");
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const errors = getAnnouncementErrors(draft, now);
  const shown = hasSubmitted ? errors : {};
  const change = (next: Partial<AnnouncementDraft>) =>
    setDraft((current) => ({ ...current, ...next }));

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    const firstError = announcementFields.find((field) => errors[field]);
    if (firstError === undefined) onSave(draft);
    else focusField(formRef.current, firstError, () => setHasSubmitted(true));
  };

  const timings = [
    {
      value: "live",
      label: wasLive ? "Giữ trên bảng thông báo" : "Đăng ngay",
    },
    { value: "scheduled", label: "Hẹn giờ đăng" },
    {
      value: "draft",
      label: wasLive ? "Rút về bản nháp" : "Lưu bản nháp, chưa ai thấy",
    },
  ] as const;

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={submit}
      className="announcement-form"
    >
      <VStack gap={5} className="min-w-0">
        <div data-field="title">
          <TextInput
            aria-required
            label="Tiêu đề"
            size="lg"
            width="100%"
            autoComplete="off"
            value={draft.title}
            onChange={(title) => change({ title })}
            status={toStatus(shown.title)}
          />
        </div>
        <Selector
          label="Loại tin"
          size="lg"
          width="100%"
          options={announcementCategories.map((value) => ({
            value,
            label: announcementCategoryLabels[value],
          }))}
          value={draft.category}
          onChange={(value) =>
            change({
              category:
                announcementCategories.find((item) => item === value) ?? "news",
            })
          }
        />
        <MediaField
          value={draft.media}
          isDisabled={isPending}
          onChange={(media) => change({ media })}
        />
        <div data-field="body">
          <TextArea
            aria-required
            label="Nội dung"
            description="Cách một dòng để sang đoạn mới. Bắt đầu dòng bằng ## để làm tiêu đề nhỏ, bằng - để làm gạch đầu dòng."
            rows={8}
            maxLength={BODY_MAX}
            value={draft.body}
            onChange={(body) => change({ body })}
            status={toStatus(shown.body)}
          />
        </div>
        <div className="course-form-pair">
          <div data-field="linkLabel">
            <TextInput
              label="Chữ trên nút"
              isOptional
              size="lg"
              width="100%"
              autoComplete="off"
              value={draft.linkLabel}
              onChange={(linkLabel) => change({ linkLabel })}
              status={toStatus(shown.linkLabel)}
            />
          </div>
          <div data-field="linkUrl">
            <TextInput
              label="Nút mở trang nào"
              isOptional
              placeholder="/courses"
              size="lg"
              width="100%"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="none"
              value={draft.linkUrl}
              onChange={(linkUrl) => change({ linkUrl })}
              status={toStatus(shown.linkUrl)}
            />
          </div>
        </div>
        <RadioList
          label="Đăng lúc nào"
          value={draft.timing}
          onChange={(value) =>
            change({
              timing:
                timings.find((item) => item.value === value)?.value ?? "draft",
            })
          }
          controlClassName="report-reasons"
        >
          {timings.map(({ value, label }) => (
            <RadioListItem
              key={value}
              value={value}
              label={label}
              className="report-reason"
            />
          ))}
        </RadioList>
        {draft.timing === "scheduled" && (
          <div data-field="publishAt">
            <DateTimeInput
              label="Giờ đăng"
              timeLabel="Giờ"
              hourFormat="24h"
              weekStartsOn="mon"
              size="lg"
              width="100%"
              value={(draft.publishAt || undefined) as DateTimeValue}
              onChange={(value) => change({ publishAt: value ?? "" })}
              status={toStatus(shown.publishAt)}
            />
          </div>
        )}
        <div data-field="expiresAt">
          <DateTimeInput
            label="Ngừng hiện lúc"
            isOptional
            description="Để trống thì thông báo ở lại tới khi bạn xóa."
            timeLabel="Giờ"
            hourFormat="24h"
            weekStartsOn="mon"
            hasClear
            size="lg"
            width="100%"
            value={(draft.expiresAt || undefined) as DateTimeValue}
            onChange={(value) => change({ expiresAt: value ?? "" })}
            status={toStatus(shown.expiresAt)}
          />
        </div>
        <Switch
          label="Ghim lên đầu bảng"
          value={draft.isPinned}
          onChange={(isPinned) => change({ isPinned })}
        />
        <div role="status">
          {isPending && progress !== null && (
            <Text as="p" display="block">
              Đang tải tệp lên, {Math.round(progress * 100)}%
            </Text>
          )}
        </div>
        <DialogActions
          type="submit"
          isPending={isPending}
          variant="primary"
          confirmLabel={
            wasLive && draft.timing === "live"
              ? "Lưu thay đổi"
              : submitLabels[draft.timing]
          }
          cancelLabel="Hủy"
          onCancel={onCancel}
        />
      </VStack>
      <Preview draft={draft} item={item} now={now} />
    </form>
  );
}
