"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { readAllFacts, unreadableFile } from "@/components/read-files";
import { UserAvatar } from "@/components/user-avatar";
import { avatarAccept, getAvatarError } from "@/lib/avatar-crop";
import { useErrorToast } from "@/components/use-error-toast";
import { getErrorMessage } from "@/lib/api-error";
import { useAccountActions } from "@/lib/session/account-actions";
import type { User } from "@/lib/types";
import { CropDialog } from "./crop-dialog";

/** Nhận URL tạm của tệp. Lỗi khi trình duyệt không mở được ảnh. */
async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export function AvatarEditor({
  user,
  isLocked,
}: {
  user: User;
  isLocked: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<string>();
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isCropping, setIsCropping] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const { saveAvatar } = useAccountActions(user);
  const showToast = useToast();
  const showError = useErrorToast();

  useEffect(() => {
    if (image !== null) return () => URL.revokeObjectURL(image.src);
  }, [image]);

  const pick = async (file: File) => {
    setError(undefined);
    const facts = (await readAllFacts([file]))?.[0];
    const nextError =
      facts === undefined ? unreadableFile : getAvatarError(facts);
    if (nextError !== undefined) {
      setError(nextError);
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      setImage(await loadImage(url));
      setIsCropping(true);
    } catch {
      URL.revokeObjectURL(url);
      setError("Không mở được ảnh này. Chọn ảnh khác.");
    }
  };

  const remove = async () => {
    if (isRemoving) return;
    setIsRemoving(true);
    try {
      await saveAvatar(null);
    } catch (error) {
      showError(error);
      return;
    } finally {
      setIsRemoving(false);
    }
    showToast({ body: "Đã xóa ảnh đại diện" });
    // Nút Xóa ảnh vừa biến mất.
    pickRef.current?.focus();
  };

  return (
    <div className="avatar-editor">
      <UserAvatar
        userId={user.id}
        nickname={user.nickname}
        avatarUrl={user.avatarUrl}
        school={user.school}
        size={96}
      />
      {!isLocked && (
        <div className="min-w-0">
          <input
            ref={inputRef}
            type="file"
            hidden
            accept={avatarAccept}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file !== undefined) void pick(file);
              // Chọn lại đúng tệp cũ vẫn phải báo thay đổi.
              event.target.value = "";
            }}
          />
          <div className="flex flex-wrap gap-2">
            <Button
              ref={pickRef}
              size="lg"
              label="Đổi ảnh"
              aria-label="Đổi ảnh đại diện"
              aria-describedby={
                error === undefined ? "avatar-hint" : "avatar-error avatar-hint"
              }
              onClick={() => inputRef.current?.click()}
            />
            {user.avatarUrl !== null && (
              <Button
                variant="ghost"
                size="lg"
                label="Xóa ảnh"
                aria-label="Xóa ảnh đại diện"
                isLoading={isRemoving}
                onClick={() => void remove()}
              />
            )}
          </div>
          <Text
            as="p"
            display="block"
            color="secondary"
            id="avatar-hint"
            className="mt-1.5"
          >
            JPG, PNG hoặc WebP, tối đa 2 MB
          </Text>
          <div role="alert">
            {error !== undefined && (
              <FieldStatus
                id="avatar-error"
                type="error"
                variant="detached"
                message={error}
              />
            )}
          </div>
        </div>
      )}
      <CropDialog
        key={image?.src}
        isOpen={isCropping}
        image={image}
        onClose={() => setIsCropping(false)}
        onSave={async (avatarUrl) => {
          try {
            await saveAvatar(avatarUrl);
          } catch (error) {
            return getErrorMessage(error);
          }
          setIsCropping(false);
          showToast({ body: "Đã đổi ảnh đại diện" });
        }}
      />
    </div>
  );
}
