"use client";

import { useId, type MouseEvent } from "react";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { burst } from "@/components/motion/burst";
import { RollingNumber } from "@/components/motion/rolling-number";
import {
  useAccountGate,
  type AccountGate,
} from "@/components/site/use-account-gate";
import { useProblemToast } from "@/components/site/use-problem-toast";
import type { DocumentView } from "@/lib/data";
import { formatFileSize } from "@/lib/format";
import { documentFormatLabels } from "@/lib/labels";
import { useBookmark, useVote } from "@/lib/session/document-reactions";
import { useSession } from "@/lib/session/session-provider";
import { DownloadButton } from "./download-button";
import { BookmarkFilledIcon, BookmarkIcon } from "@/themes/vnudocs/icons";

type ActionsDocument = Pick<
  DocumentView,
  | "id"
  | "title"
  | "format"
  | "extension"
  | "pageCount"
  | "sizeBytes"
  | "uploaderId"
  | "upvotes"
  | "downvotes"
>;

const getFileText = ({ format, pageCount, sizeBytes }: ActionsDocument) =>
  [
    documentFormatLabels[format],
    pageCount !== null && `${pageCount} trang`,
    formatFileSize(sizeBytes),
  ]
    .filter(Boolean)
    .join(", ");

const popupProps = ({ isGuest }: AccountGate) =>
  isGuest ? ({ "aria-haspopup": "dialog" } as const) : undefined;

function VoteButtons({ document }: { document: ActionsDocument }) {
  const { user } = useSession();
  const {
    isOwn: ownsDocument,
    choice,
    upvotes,
    downvotes,
    toggleVote,
  } = useVote(document);
  const gate = useAccountGate({
    title: "Đăng nhập để vote",
    reason:
      "Mỗi tài khoản email VNU vote một lần cho mỗi tài liệu. Xem và tải xuống không cần đăng nhập.",
  });
  const reportProblem = useProblemToast();
  const vote = (value: 1 | -1, { currentTarget }: MouseEvent) =>
    gate.guard(() => {
      if (choice !== value) burst(currentTarget, value === 1 ? "up" : "down");
      toggleVote(value).catch((error: unknown) =>
        reportProblem(error, `vote-${document.id}`),
      );
    });
  const reasonId = useId();
  const isOwn =
    ownsDocument || (user !== null && user.id === document.uploaderId);
  const shared = {
    isDisabled: isOwn,
    "aria-describedby": isOwn ? reasonId : undefined,
    ...popupProps(gate),
  };

  return (
    <>
      <ToggleButton
        {...shared}
        className="action-pill action-up"
        label={`Upvote, đang có ${upvotes}`}
        isPressed={choice === 1}
        onPressedChange={(_, event) => vote(1, event)}
        icon={<Icon icon="arrowUp" size="md" />}
      >
        <RollingNumber value={upvotes} />
      </ToggleButton>
      <ToggleButton
        {...shared}
        className="action-pill action-down"
        label={`Downvote, đang có ${downvotes}`}
        isPressed={choice === -1}
        onPressedChange={(_, event) => vote(-1, event)}
        icon={<Icon icon="arrowDown" size="md" />}
      >
        <RollingNumber value={downvotes} />
      </ToggleButton>
      {isOwn && (
        <Text
          as="p"
          id={reasonId}
          display="block"
          color="secondary"
          className="action-reason"
        >
          Bạn đăng tài liệu này nên không vote được.
        </Text>
      )}
      {gate.invite}
    </>
  );
}

function SaveButton({ documentId }: { documentId: string }) {
  const { isSaved, setIsSaved } = useBookmark(documentId);
  const gate = useAccountGate({
    title: "Đăng nhập để lưu tài liệu",
    reason:
      "Tài liệu đã lưu nằm trong tủ tài liệu của bạn. Xem và tải xuống không cần đăng nhập.",
  });
  const reportProblem = useProblemToast();
  const toggle = ({ currentTarget }: MouseEvent) => {
    if (!isSaved) burst(currentTarget, "save");
    setIsSaved(!isSaved).catch((error: unknown) =>
      reportProblem(error, `save-${documentId}`),
    );
  };
  const label = isSaved ? "Đã lưu" : "Lưu";
  return (
    <>
      <ToggleButton
        label={label}
        isPressed={isSaved}
        onPressedChange={(_, event) => gate.guard(() => toggle(event))}
        icon={<Icon icon={BookmarkIcon} size="md" />}
        pressedIcon={<Icon icon={BookmarkFilledIcon} size="md" />}
        className="action-pill action-save"
        {...popupProps(gate)}
      >
        {label}
      </ToggleButton>
      {gate.invite}
    </>
  );
}

/** Tải xuống, vote và lưu. Trên điện thoại nằm ngay dưới tiêu đề. */
export function DocumentActions({ document }: { document: ActionsDocument }) {
  return (
    <section aria-label="Tải xuống và vote" className="side-card actions-card">
      <div className="actions-download">
        <DownloadButton
          document={document}
          variant="primary"
          className="h-14 w-full text-lg"
        />
        <Text as="p" display="block" color="secondary" className="actions-file">
          {getFileText(document)}
        </Text>
      </div>
      <div className="actions-pills">
        <VoteButtons document={document} />
        <SaveButton documentId={document.id} />
      </div>
    </section>
  );
}
