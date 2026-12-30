"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { readAllFacts, unreadableFile } from "@/components/read-files";
import { avatarAccept, getAvatarError } from "@/lib/avatar-crop";
import { FEEDBACK_IMAGES } from "@/lib/feedback";
import { shrinkImage } from "@/lib/shrink-image";
import { ImageIcon } from "@/themes/vnudocs/icons";

export interface PickedImage {
  id: string;
  /** Đã vẽ lại nên không còn vị trí chụp trong ảnh. */
  file: Blob;
  url: string;
}

async function toPicked(file: File): Promise<PickedImage | string> {
  const facts = (await readAllFacts([file]))?.[0];
  if (facts === undefined) return unreadableFile;
  const error = getAvatarError(facts);
  if (error !== undefined) return error;
  try {
    const image = await shrinkImage(file);
    return {
      id: crypto.randomUUID(),
      file: image,
      url: URL.createObjectURL(image),
    };
  } catch {
    return "Không mở được ảnh này. Chọn ảnh khác.";
  }
}

const release = ({ url }: PickedImage) => URL.revokeObjectURL(url);

/** Ảnh kèm theo thư góp ý, chỉ gửi đi khi bấm gửi thư. */
export function FeedbackImages({
  value,
  isDisabled,
  onChange,
}: {
  value: PickedImage[];
  isDisabled: boolean;
  onChange: (images: PickedImage[]) => void;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  const latestRef = useRef(value);
  const [error, setError] = useState<string>();
  const [isReading, setIsReading] = useState(false);

  useEffect(() => {
    latestRef.current = value;
  }, [value]);
  useEffect(() => () => latestRef.current.forEach(release), []);

  const add = async (files: readonly File[]) => {
    if (files.length === 0) return;
    setIsReading(true);
    let problem: string | undefined;
    const next = [...latestRef.current];
    // Lần lượt từng ảnh, vì mở cùng lúc nhiều ảnh lớn dễ đầy bộ nhớ.
    for (const file of files) {
      if (next.length >= FEEDBACK_IMAGES) {
        problem = `Mỗi thư kèm tối đa ${FEEDBACK_IMAGES} ảnh.`;
        break;
      }
      const image = await toPicked(file);
      if (typeof image === "string") problem = image;
      else next.push(image);
    }
    onChange(next);
    setError(problem);
    setIsReading(false);
  };

  return (
    <div role="group" aria-labelledby={`${id}-label`}>
      <VisibleLabel id={id} />
      {value.length > 0 && (
        <ul className="feedback-picks">
          {value.map((image, index) => (
            <li
              key={image.id}
              style={{ backgroundImage: `url("${image.url}")` }}
            >
              <IconButton
                size="lg"
                label={`Bỏ ảnh ${index + 1}`}
                icon={<Icon icon="close" />}
                isDisabled={isDisabled}
                onClick={() => {
                  release(image);
                  setError(undefined);
                  onChange(value.filter((item) => item.id !== image.id));
                  pickRef.current?.focus();
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept={avatarAccept}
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
        label={value.length === 0 ? "Chọn ảnh" : "Thêm ảnh"}
        icon={<ImageIcon className="size-5" />}
        isLoading={isReading}
        isDisabled={isDisabled || value.length >= FEEDBACK_IMAGES}
        aria-describedby={
          error === undefined ? `${id}-hint` : `${id}-error ${id}-hint`
        }
        onClick={() => inputRef.current?.click()}
      />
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

const VisibleLabel = ({ id }: { id: string }) => (
  <div className="mb-3">
    <Text as="p" display="block" id={`${id}-label`} weight="semibold">
      Ảnh kèm theo
    </Text>
    <Text as="p" display="block" color="secondary" id={`${id}-hint`}>
      Không bắt buộc. Tối đa {FEEDBACK_IMAGES} ảnh JPG, PNG hoặc WebP, mỗi ảnh
      tới 5 MB.
    </Text>
  </div>
);
