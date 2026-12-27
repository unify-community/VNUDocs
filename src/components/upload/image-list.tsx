"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { moveItem } from "@/lib/upload-files";
import { createThumbnailRef } from "./draw-thumbnail";

export interface PickedImage {
  id: string;
  file: File;
}

interface ImageListProps {
  images: readonly PickedImage[];
  isDisabled: boolean;
  onChange: (images: readonly PickedImage[]) => void;
  onAdd: () => void;
}

/** Ảnh đã chọn, theo đúng thứ tự trang của PDF sẽ ghép. */
export function ImageList({
  images,
  isDisabled,
  onChange,
  onAdd,
}: ImageListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const focusButton = (index: number, actions: readonly string[]) => {
    const tile = listRef.current?.children[index];
    const button = actions
      .map((action) =>
        tile?.querySelector<HTMLButtonElement>(
          `[data-action="${action}"]:not([disabled], [aria-disabled="true"])`,
        ),
      )
      .find((item) => item != null);
    (button ?? addRef.current)?.focus();
  };

  const move = (from: number, step: 1 | -1) => {
    const to = from + step;
    // Ô được chuyển chỗ trong trang thì mất focus, nên phải đưa focus theo.
    flushSync(() => {
      onChange(moveItem(images, from, to));
      setMessage(`Ảnh đã chuyển tới vị trí ${to + 1} trên ${images.length}`);
    });
    focusButton(to, step === 1 ? ["later", "earlier"] : ["earlier", "later"]);
  };

  const remove = (index: number) => {
    flushSync(() => {
      onChange(images.toSpliced(index, 1));
      setMessage(`Đã xóa ảnh ${index + 1}, còn ${images.length - 1} ảnh`);
    });
    focusButton(Math.min(index, images.length - 2), ["remove"]);
  };

  const dragOver = (index: number) => {
    const from = images.findIndex(({ id }) => id === draggedId);
    if (from !== -1 && from !== index) onChange(moveItem(images, from, index));
  };

  return (
    <div className="mt-5">
      <Text as="p" display="block" weight="semibold">
        {images.length} ảnh, sẽ ghép thành một PDF
      </Text>
      <Text as="p" display="block" color="secondary">
        Kéo ảnh hoặc dùng nút mũi tên để đổi thứ tự. Vị trí chụp trong ảnh được
        xóa trước khi gửi.
      </Text>
      <VisuallyHidden>
        <span role="status">{message}</span>
      </VisuallyHidden>
      <ul ref={listRef} className="image-list">
        {images.map(({ id, file }, index) => (
          <li
            key={id}
            draggable={!isDisabled}
            data-dragged={id === draggedId || undefined}
            onDragStart={(event) => {
              event.dataTransfer.effectAllowed = "move";
              setDraggedId(id);
            }}
            onDragEnter={() => dragOver(index)}
            onDragOver={(event) => {
              if (draggedId !== null) event.preventDefault();
            }}
            onDragEnd={() => setDraggedId(null)}
            className="image-tile"
          >
            <ImagePreview file={file} label={`Ảnh ${index + 1}: ${file.name}`} />
            <span aria-hidden className="image-number">
              {index + 1}
            </span>
            <IconButton
              data-action="remove"
              variant="secondary"
              size="lg"
              label={`Xóa ảnh ${index + 1}`}
              icon={<Icon icon="close" size="sm" />}
              isDisabled={isDisabled}
              onClick={() => remove(index)}
              className="image-remove"
            />
            <div className="image-moves">
              <IconButton
                data-action="earlier"
                size="lg"
                label={`Chuyển ảnh ${index + 1} lên trước`}
                icon={<Icon icon="chevronLeft" size="sm" />}
                isDisabled={isDisabled || index === 0}
                onClick={() => move(index, -1)}
              />
              <IconButton
                data-action="later"
                size="lg"
                label={`Chuyển ảnh ${index + 1} xuống sau`}
                icon={<Icon icon="chevronRight" size="sm" />}
                isDisabled={isDisabled || index === images.length - 1}
                onClick={() => move(index, 1)}
              />
            </div>
          </li>
        ))}
        <li>
          <button
            ref={addRef}
            type="button"
            disabled={isDisabled}
            onClick={onAdd}
            className="image-add"
          >
            Thêm ảnh
          </button>
        </li>
      </ul>
    </div>
  );
}

/** Tách riêng để React Compiler giữ nguyên ref, ảnh không bị vẽ lại khi đổi chỗ. */
function ImagePreview({ file, label }: { file: File; label: string }) {
  return (
    <canvas
      ref={createThumbnailRef(file)}
      role="img"
      aria-label={label}
      className="image-preview"
    />
  );
}
