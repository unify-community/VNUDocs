"use client";

import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { Button } from "@astryxdesign/core/Button";
import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { readAllFacts, unreadableFile } from "@/components/read-files";
import { avatarAccept, getAvatarError } from "@/lib/avatar-crop";
import {
  isValidMediaSet,
  MAX_IMAGES,
  VIDEO_MAX_BYTES,
  type DraftMedia,
} from "@/lib/notices";
import { shrinkImage } from "@/lib/shrink-image";

const videoTypes = ["video/mp4", "video/webm"];

function getMixError(items: readonly DraftMedia[]): string | undefined {
  if (isValidMediaSet(items.map(({ kind }) => kind))) return undefined;
  return items.some(({ kind }) => kind === "video")
    ? "Mỗi thông báo có nhiều ảnh hoặc đúng một video. Bỏ bớt trước khi thêm."
    : `Mỗi thông báo có tối đa ${MAX_IMAGES} ảnh.`;
}

async function toDraftMedia(file: File): Promise<DraftMedia | string> {
  const base = { id: crypto.randomUUID(), alt: "" };
  if (videoTypes.includes(file.type)) {
    if (file.size > VIDEO_MAX_BYTES)
      return "Video nặng hơn 50 MB. Cắt ngắn hoặc giảm chất lượng rồi chọn lại.";
    const url = URL.createObjectURL(file);
    return { ...base, kind: "video", url, file };
  }
  const facts = (await readAllFacts([file]))?.[0];
  if (facts === undefined) return unreadableFile;
  if (getAvatarError(facts) !== undefined)
    return "Chỉ nhận ảnh JPG, PNG, WebP tới 5 MB, hoặc video MP4, WebM tới 50 MB.";
  try {
    const image = await shrinkImage(file);
    const url = URL.createObjectURL(image);
    return { ...base, kind: "image", url, file: image };
  } catch {
    return "Không mở được ảnh này. Chọn ảnh khác.";
  }
}

const release = ({ file, url }: DraftMedia) => {
  if (file !== null) URL.revokeObjectURL(url);
};

/** Nhiều ảnh hoặc một video. Tệp chỉ tải lên khi lưu thông báo. */
export function MediaField({
  value,
  isDisabled,
  onChange,
}: {
  value: DraftMedia[];
  isDisabled: boolean;
  onChange: (media: DraftMedia[]) => void;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  const latestRef = useRef(value);
  const [error, setError] = useState<string>();
  const [isReading, setIsReading] = useState(false);
  const [isOver, setIsOver] = useState(false);

  useEffect(() => {
    latestRef.current = value;
  }, [value]);
  useEffect(() => () => latestRef.current.forEach(release), []);

  const add = async (files: readonly File[]) => {
    if (files.length === 0 || isReading || isDisabled) return;
    setIsReading(true);
    const added: DraftMedia[] = [];
    let problem: string | undefined;
    // Lần lượt từng ảnh, vì mở cùng lúc nhiều ảnh lớn dễ đầy bộ nhớ.
    for (const file of files) {
      const media = await toDraftMedia(file);
      if (typeof media === "string") problem = media;
      else added.push(media);
    }
    const next = [...latestRef.current, ...added];
    const mixError = getMixError(next);
    if (mixError === undefined) {
      if (added.length > 0) onChange(next);
    } else added.forEach(release);
    setError(mixError ?? problem);
    setIsReading(false);
  };
  const drop = (event: DragEvent) => {
    if (!event.dataTransfer.types.includes("Files")) return;
    event.preventDefault();
    setIsOver(false);
    void add([...event.dataTransfer.files]);
  };
  const move = (index: number, step: number) => {
    const next = [...value];
    const [item] = next.splice(index, 1);
    if (item !== undefined) next.splice(index + step, 0, item);
    onChange(next);
  };
  const isFull = value[0]?.kind === "video" || value.length >= MAX_IMAGES;

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <Text as="p" display="block" id={`${id}-label`} weight="semibold">
        Ảnh hoặc video
      </Text>
      <div
        data-over={isOver || undefined}
        onDragOver={(event) => {
          if (!event.dataTransfer.types.includes("Files")) return;
          event.preventDefault();
          setIsOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null))
            setIsOver(false);
        }}
        onDrop={drop}
        className="media-field"
      >
        <Text as="p" display="block" color="secondary" id={`${id}-hint`}>
          Không bắt buộc. Tối đa {MAX_IMAGES} ảnh JPG, PNG, WebP, hoặc một video
          MP4, WebM tới 50 MB. Ảnh rộng gấp đôi chiều cao là vừa khung.
        </Text>
        {value.length > 0 && (
          <ol className="media-items">
            {value.map((item, index) => {
              const name = item.kind === "video" ? "video" : `ảnh ${index + 1}`;
              return (
                <li key={item.id} className="media-item">
                  {item.kind === "video" ? (
                    <video
                      src={item.url}
                      muted
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <span
                      className="media-thumb"
                      style={{ backgroundImage: `url("${item.url}")` }}
                    />
                  )}
                  <TextInput
                    label={`Mô tả ${name}`}
                    isOptional
                    size="lg"
                    width="100%"
                    autoComplete="off"
                    value={item.alt}
                    onChange={(alt) =>
                      onChange(
                        value.map((other) =>
                          other.id === item.id ? { ...other, alt } : other,
                        ),
                      )
                    }
                  />
                  <div className="media-actions">
                    {value.length > 1 && (
                      <>
                        <IconButton
                          variant="ghost"
                          size="lg"
                          label={`Đưa ${name} lên trước`}
                          icon={<Icon icon="chevronLeft" />}
                          isDisabled={index === 0 || isDisabled}
                          onClick={() => move(index, -1)}
                        />
                        <IconButton
                          variant="ghost"
                          size="lg"
                          label={`Đưa ${name} ra sau`}
                          icon={<Icon icon="chevronRight" />}
                          isDisabled={index === value.length - 1 || isDisabled}
                          onClick={() => move(index, 1)}
                        />
                      </>
                    )}
                    <IconButton
                      variant="ghost"
                      size="lg"
                      label={`Bỏ ${name}`}
                      icon={<Icon icon="close" />}
                      isDisabled={isDisabled}
                      onClick={() => {
                        release(item);
                        setError(undefined);
                        onChange(value.filter(({ id }) => id !== item.id));
                        pickRef.current?.focus();
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          accept={`${avatarAccept},.mp4,.webm`}
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            // Chọn lại đúng tệp cũ vẫn phải báo thay đổi.
            event.target.value = "";
            void add(files);
          }}
        />
        <div>
          <Button
            ref={pickRef}
            size="lg"
            label={value.length === 0 ? "Chọn từ máy" : "Thêm ảnh"}
            isLoading={isReading}
            isDisabled={isDisabled || isFull}
            aria-describedby={
              error === undefined ? `${id}-hint` : `${id}-error ${id}-hint`
            }
            onClick={() => inputRef.current?.click()}
          />
        </div>
      </div>
      <div role="alert">
        {error !== undefined && (
          <FieldStatus
            id={`${id}-error`}
            type="error"
            variant="detached"
            message={error}
          />
        )}
      </div>
    </div>
  );
}
