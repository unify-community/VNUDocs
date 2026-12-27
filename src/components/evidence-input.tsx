"use client";

import { useState } from "react";
import { FileInput } from "@astryxdesign/core/FileInput";
import { readAllFacts, unreadableFile } from "@/components/read-files";
import { toStatus } from "@/components/to-status";
import {
  evidenceAccept,
  getEvidenceError,
  wrongEvidenceType,
} from "@/lib/upload-files";

interface EvidenceInputProps {
  label: string;
  description: string;
  value: File | null;
  onChange: (file: File | null) => void;
  isRequired?: boolean;
  /** Lỗi của biểu mẫu, chỉ hiện khi bản thân tệp không có lỗi. */
  error: string | undefined;
}

/** Ô chọn một ảnh hoặc một PDF, kiểm tra cả nội dung chứ không chỉ đuôi tệp. */
export function EvidenceInput({
  label,
  description,
  value,
  onChange,
  isRequired = false,
  error,
}: EvidenceInputProps) {
  const [fileError, setFileError] = useState<string>();

  const change = async (next: File | File[] | null) => {
    const picked = Array.isArray(next) ? (next[0] ?? null) : next;
    if (picked === null) {
      // FileInput báo null cả khi bấm xóa lẫn khi tự loại tệp sai loại. Chưa có
      // tệp thì không có gì để xóa, nên đó là tệp bị loại.
      setFileError(value === null ? wrongEvidenceType : undefined);
      onChange(null);
      return;
    }
    const [facts] = (await readAllFacts([picked])) ?? [];
    const found =
      facts === undefined ? unreadableFile : getEvidenceError(facts);
    setFileError(found);
    onChange(found === undefined ? picked : null);
  };

  return (
    <FileInput
      aria-required={isRequired}
      label={label}
      description={description}
      placeholder="Chọn ảnh hoặc PDF"
      size="lg"
      width="100%"
      accept={evidenceAccept}
      value={value}
      onChange={(next) => void change(next)}
      status={toStatus(fileError ?? error)}
    />
  );
}
