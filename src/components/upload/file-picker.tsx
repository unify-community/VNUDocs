"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { Button } from "@astryxdesign/core/Button";
import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { CatPeek } from "@/components/illustrations/cats";
import { formatFileSize } from "@/lib/format";
import { documentFormatLabels } from "@/lib/labels";
import type { DocumentFormat } from "@/lib/types";
import {
  MAX_FILE_LABEL,
  checkFiles,
  documentAccept,
  imageAccept,
  type FileKind,
} from "@/lib/upload-files";
import { ImageList, type PickedImage } from "./image-list";
import { readAllFacts, unreadableFile } from "@/components/read-files";
import { poke } from "@/components/motion/play-props";

/** Nhiều ảnh, hoặc một tệp khác. */
export type PickedFile =
  | { kind: "images"; images: readonly PickedImage[] }
  | { kind: "single"; file: File; format: DocumentFormat };

interface FilePickerProps {
  value: PickedFile | null;
  /** Lỗi của biểu mẫu, ví dụ chưa chọn tệp. */
  error: string | undefined;
  isDisabled: boolean;
  onChange: (value: PickedFile | null) => void;
}

function toCurrent(
  value: PickedFile | null,
): { kind: FileKind; count: number } | null {
  if (value?.kind === "images") {
    return { kind: "image", count: value.images.length };
  }
  return value?.kind === "single" ? { kind: value.format, count: 1 } : null;
}

export function FilePicker({
  value,
  error,
  isDisabled,
  onChange,
}: FilePickerProps) {
  const errorId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  const [checkError, setCheckError] = useState<string>();
  const [isOver, setIsOver] = useState(false);
  const shownError = checkError ?? error;
  const images = value?.kind === "images" ? value.images : [];

  const change = (next: PickedFile | null) => {
    setCheckError(undefined);
    onChange(next);
  };

  const add = async (files: readonly File[]) => {
    if (files.length === 0 || isDisabled) return;
    const facts = await readAllFacts(files);
    const check =
      facts === null
        ? { error: unreadableFile }
        : checkFiles(facts, toCurrent(value));
    const [first] = files;
    if (check.error !== undefined || first === undefined) {
      setCheckError(check.error);
      return;
    }
    if (check.kind === "image") {
      const added = files.map((file) => ({ id: crypto.randomUUID(), file }));
      change({ kind: "images", images: [...images, ...added] });
    } else {
      change({ kind: "single", file: first, format: check.kind });
    }
  };

  const drop = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setIsOver(false);
    void add([...event.dataTransfer.files]);
  };

  const removeSingle = () => {
    change(null);
    pickRef.current?.focus();
  };

  return (
    <div role="group" aria-labelledby="upload-file">
      <div
        data-over={isOver || undefined}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={(event) => {
          // Rê qua chữ bên trong cũng bắn sự kiện này.
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setIsOver(false);
        }}
        onDrop={drop}
        className="dropzone"
      >
        <div aria-hidden {...poke} className="dropzone-cat">
          <CatPeek />
        </div>
        <Heading level={3} className="dropzone-title">
          <span className="drop-hint">Kéo tệp vào đây</span>
          <span className="tap-hint">Tệp bạn muốn góp</span>
        </Heading>
        <Text as="p" display="block" id={hintId}>
          PDF, Markdown, code, hoặc nhiều ảnh JPG, PNG. Mỗi tệp tối đa{" "}
          {MAX_FILE_LABEL}.
        </Text>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept={images.length > 0 ? imageAccept : documentAccept}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            // Chọn lại đúng tệp cũ vẫn phải báo thay đổi.
            event.target.value = "";
            void add(files);
          }}
        />
        <Button
          ref={pickRef}
          size="lg"
          label="Chọn từ máy"
          isDisabled={isDisabled}
          aria-describedby={
            shownError === undefined ? hintId : `${errorId} ${hintId}`
          }
          onClick={() => inputRef.current?.click()}
          className="mt-4 px-5"
        />
      </div>
      {shownError !== undefined && (
        <div role="alert" className="mt-2">
          <FieldStatus
            id={errorId}
            type="error"
            variant="detached"
            message={shownError}
          />
        </div>
      )}
      {value?.kind === "images" && (
        <ImageList
          images={value.images}
          isDisabled={isDisabled}
          onChange={(next) =>
            change(next.length === 0 ? null : { kind: "images", images: next })
          }
          onAdd={() => inputRef.current?.click()}
        />
      )}
      {value?.kind === "single" && (
        <div className="picked-file">
          <div className="min-w-0">
            <Text
              as="p"
              display="block"
              weight="semibold"
              wordBreak="break-word"
            >
              {value.file.name}
            </Text>
            <Text as="p" display="block" color="secondary">
              {documentFormatLabels[value.format]},{" "}
              {formatFileSize(value.file.size)}
            </Text>
          </div>
          <Button
            size="lg"
            label="Bỏ tệp này"
            isDisabled={isDisabled}
            onClick={removeSingle}
          />
        </div>
      )}
    </div>
  );
}
