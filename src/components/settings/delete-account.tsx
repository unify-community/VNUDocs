"use client";

import { useRef, useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { DialogContent } from "@/components/site/dialog-content";
import { Link } from "@astryxdesign/core/Link";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VStack } from "@astryxdesign/core/VStack";
import type { AccountPageProps } from "@/components/account/require-account";
import { DialogActions } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import { deletedUserLabel } from "@/lib/labels";
import { matchesNickname } from "@/lib/profile";
import { getErrorMessage } from "@/lib/api-error";
import { useAccountActions } from "@/lib/session/account-actions";
import { useSession } from "@/lib/session/session-context";
import type { DeletionMode } from "@/lib/session/account-setup";

const modeLabels: Record<DeletionMode, string> = {
  delete: "Xóa hết tài liệu của tôi",
  anonymize: `Giữ tài liệu, thay tên tôi bằng “${deletedUserLabel}”`,
};
const modes = Object.keys(modeLabels) as DeletionMode[];

function DeleteAccountForm({
  nickname,
  isLocked,
  onDelete,
  onCancel,
}: {
  nickname: string;
  isLocked: boolean;
  /** Ném lỗi khi máy chủ chưa xóa được. */
  onDelete: (mode: DeletionMode) => Promise<void>;
  onCancel: () => void;
}) {
  const [mode, setMode] = useState<DeletionMode | null>(null);
  const [typed, setTyped] = useState("");
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const modeRef = useRef<HTMLDivElement>(null);
  const nicknameRef = useRef<HTMLInputElement>(null);
  const isMatched = matchesNickname(typed, nickname);

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    if (isDeleting) return;
    if (mode !== null && isMatched) {
      setNotice(null);
      setIsDeleting(true);
      try {
        await onDelete(mode);
      } catch (error) {
        setNotice(getErrorMessage(error));
        setIsDeleting(false);
      }
      return;
    }
    // Lỗi phải có trên trang trước khi focus tới, để được đọc cùng tên ô.
    flushSync(() => setHasSubmitted(true));
    if (mode === null) modeRef.current?.querySelector("input")?.focus();
    else nicknameRef.current?.focus();
  };

  return (
    <form noValidate onSubmit={(event) => void handleSubmit(event)}>
      <VStack gap={5}>
        <Text as="p">Thông tin cá nhân của bạn sẽ bị xóa ngay.</Text>
        <RadioList
          ref={modeRef}
          label="Với tài liệu đã góp"
          value={mode ?? ""}
          onChange={(value) =>
            setMode(modes.find((item) => item === value) ?? null)
          }
          status={
            hasSubmitted && mode === null
              ? toStatus("Chọn cách xử lý tài liệu đã góp.")
              : undefined
          }
          controlClassName="report-reasons"
        >
          {modes.map((item) => (
            <RadioListItem
              key={item}
              value={item}
              label={modeLabels[item]}
              className="report-reason"
            />
          ))}
        </RadioList>
        <Text as="p" className="settings-note">
          Tài liệu đang tranh chấp được giữ tới khi xử lý xong. Nhật ký đồng ý
          được giữ theo{" "}
          <Link href="/privacy" target="_blank" hasUnderline>
            Chính sách bảo mật
          </Link>
          .
        </Text>
        {isLocked && (
          <Text as="p" className="settings-note">
            Tài khoản đang bị khóa. Xóa tài khoản không gỡ lệnh khóa: VNUDocs
            giữ lại mã băm của email, và đăng ký lại bằng email này thì vẫn bị
            khóa.
          </Text>
        )}
        <TextInput
          ref={nicknameRef}
          aria-required
          label="Gõ nickname để xác nhận"
          description={`Nickname của bạn là ${nickname}.`}
          size="lg"
          value={typed}
          onChange={setTyped}
          autoComplete="off"
          autoCapitalize="none"
          hasAutoCorrect={false}
          hasSpellCheck={false}
          status={
            hasSubmitted && !isMatched
              ? toStatus(`Gõ đúng “${nickname}”, kể cả chữ hoa.`)
              : undefined
          }
        />
        <div role="alert">
          {notice !== null && (
            <Text as="p" display="block" weight="semibold">
              {notice}
            </Text>
          )}
        </div>
        <DialogActions
          type="submit"
          isPending={isDeleting}
          variant="destructive"
          confirmLabel="Xóa tài khoản"
          cancelLabel="Giữ lại"
          onCancel={onCancel}
        />
      </VStack>
    </form>
  );
}

export function DeleteAccount({ user }: Pick<AccountPageProps, "user">) {
  const { deleteAccount } = useAccountActions(user);
  const { status } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  // Mở lại thì bắt đầu từ đầu, không giữ lựa chọn của lần trước.
  const [attempt, setAttempt] = useState(0);
  const showToast = useToast();

  return (
    <>
      <Button
        variant="caution"
        size="lg"
        label="Xóa tài khoản"
        aria-haspopup="dialog"
        onClick={() => {
          setAttempt(attempt + 1);
          setIsOpen(true);
        }}
      />
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        purpose="form"
        width={560}
        maxHeight="var(--card-height)"
        padding={6}
        className="glass glass-dense floating-card"
      >
        <DialogContent title="Xóa tài khoản" onOpenChange={setIsOpen}>
          <DeleteAccountForm
            key={attempt}
            nickname={user.nickname}
            isLocked={status === "locked"}
            onCancel={() => setIsOpen(false)}
            onDelete={async (mode) => {
              // Trang này tự về trang chủ khi không còn ai đăng nhập.
              await deleteAccount(mode);
              setIsOpen(false);
              showToast({ body: "Đã xóa tài khoản" });
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
