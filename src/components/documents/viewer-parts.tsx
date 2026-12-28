"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { FileProblem } from "./read-document-file";
import { DownloadButton, type DownloadableDocument } from "./download-button";

export interface TextViewProps {
  text: string;
  fileName: string;
}

const problemCopy: Record<FileProblem, { title: string; description: string }> =
  {
    network: {
      title: "Chưa tải được tệp",
      description: "Kiểm tra kết nối mạng rồi thử lại.",
    },
    missing: {
      title: "Không tìm thấy tệp",
      description:
        "Tệp không còn trên máy chủ, hoặc được gửi ở một tab khác nên không mở được ở đây.",
    },
    broken: {
      title: "Tệp bị hỏng",
      description:
        "Trình xem không đọc được tệp này. Bạn có thể tải xuống rồi mở thử bằng phần mềm khác.",
    },
    password: {
      title: "PDF có mật khẩu",
      description:
        "Trình xem không mở được tệp có mật khẩu. Tải xuống rồi mở bằng mật khẩu của tệp.",
    },
    unsupported: {
      title: "Chưa xem được tệp này ở đây",
      description: "Tải xuống để mở bằng phần mềm trên máy của bạn.",
    },
  };

export function ViewerProblem({
  problem,
  detail,
  document,
  onRetry,
}: {
  problem: FileProblem;
  /** Thay câu mô tả chung khi biết rõ lý do. */
  detail?: string;
  document: DownloadableDocument;
  onRetry: () => void;
}) {
  return (
    <div role="alert" className="viewer-paper viewer-message">
      <EmptyState
        headingLevel={2}
        title={problemCopy[problem].title}
        description={detail ?? problemCopy[problem].description}
        actions={
          problem === "network" ? (
            <Button
              variant="primary"
              size="lg"
              label="Thử lại"
              onClick={onRetry}
            />
          ) : problem === "missing" ? undefined : (
            <DownloadButton document={document} variant="primary" />
          )
        }
      />
    </div>
  );
}

/** `progress` từ 0 đến 1, null khi không biết còn bao lâu. */
export function ViewerLoading({
  label,
  progress,
}: {
  label: string;
  progress: number | null;
}) {
  return (
    <div className="viewer-paper viewer-message">
      <div className="viewer-progress">
        <ProgressBar
          label={label}
          isIndeterminate={progress === null}
          value={Math.round((progress ?? 0) * 100)}
          hasValueLabel
        />
      </div>
    </div>
  );
}

/** Số trang đang xem. Bấm vào thì thành ô nhập trang cần tới. */
export function PageField({
  page,
  pageCount,
  onGo,
}: {
  page: number;
  pageCount: number;
  onGo: (page: number) => void;
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  /** null khi không nhập. */
  const [draft, setDraft] = useState<string | null>(null);

  const open = () => {
    // Bàn phím điện thoại chỉ hiện khi focus xảy ra ngay trong lần bấm.
    flushSync(() => setDraft(String(page)));
    formRef.current?.querySelector("input")?.select();
  };
  const go = () => {
    const target = Number(draft);
    if (target > 0) onGo(Math.min(target, pageCount));
  };
  const close = () => {
    flushSync(() => setDraft(null));
    buttonRef.current?.focus();
  };

  if (draft === null) {
    return (
      <Button
        ref={buttonRef}
        variant="ghost"
        label={`Trang ${page} / ${pageCount}`}
        aria-label={`Trang ${page} / ${pageCount}, bấm để nhập trang cần tới`}
        onClick={open}
        className="viewer-value min-h-11.5 px-3"
      />
    );
  }
  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event: SubmitEvent) => {
        event.preventDefault();
        go();
        close();
      }}
      className="viewer-goto"
    >
      <TextInput
        label={`Trang cần tới, từ 1 đến ${pageCount}`}
        isLabelHidden
        size="lg"
        inputMode="numeric"
        enterKeyHint="go"
        autoComplete="off"
        value={draft}
        onChange={(value) => setDraft(value.replace(/\D/g, "").slice(0, 5))}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          // Escape ở đây chỉ bỏ nhập, không thoát toàn màn hình.
          event.stopPropagation();
          close();
        }}
        onBlur={() => {
          go();
          setDraft(null);
        }}
        width="4.5rem"
      />
      <span className="viewer-value">/ {pageCount}</span>
    </form>
  );
}
