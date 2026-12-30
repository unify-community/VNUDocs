"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { usePathname } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { DialogContent } from "@/components/site/dialog-content";
import { HStack } from "@astryxdesign/core/HStack";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { VStack } from "@astryxdesign/core/VStack";
import { toStatus } from "@/components/to-status";
import { getErrorMessage } from "@/lib/api-error";
import { sendFeedback } from "@/lib/client-api";
import {
  FEEDBACK_MAX,
  feedbackKindLabels,
  feedbackKinds,
  getFeedbackErrors,
  type FeedbackDraft,
} from "@/lib/feedback";
import { addMockFeedback } from "@/lib/session/feedback-store";
import { isMockMode } from "@/lib/session/mock-mode";
import { MOCK_NOW } from "@/lib/session/mock-source";
import { useSession } from "@/lib/session/session-provider";
import { toDataUrl } from "@/lib/shrink-image";
import { ChatIcon } from "@/themes/vnudocs/icons";
import { FeedbackImages, type PickedImage } from "./feedback-images";
import { useAccountGate } from "./use-account-gate";

const PAGE_MAX = 200;

function FeedbackForm({
  onSent,
  onCancel,
}: {
  onSent: () => void;
  onCancel: () => void;
}) {
  const pathname = usePathname();
  const { user } = useSession();
  const [draft, setDraft] = useState<FeedbackDraft>({
    kind: null,
    message: "",
  });
  const [images, setImages] = useState<PickedImage[]>([]);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [problem, setProblem] = useState("");
  const kindRef = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);
  const errors = getFeedbackErrors(draft);
  const shown = hasSubmitted ? errors : {};

  const send = async () => {
    if (draft.kind === null) return;
    setIsSending(true);
    setProblem("");
    const input = {
      kind: draft.kind,
      message: draft.message.trim(),
      page: pathname.length > PAGE_MAX ? null : pathname,
    };
    try {
      if (isMockMode) {
        addMockFeedback({
          ...input,
          id: crypto.randomUUID(),
          status: "new",
          note: null,
          createdAt: MOCK_NOW,
          handledAt: null,
          handlerNickname: null,
          sender: {
            id: user?.id ?? "",
            nickname: user?.nickname ?? null,
            school: user?.school ?? null,
          },
          images: await Promise.all(
            images.map(async ({ id, file }) => ({
              id,
              url: await toDataUrl(file),
            })),
          ),
        });
      } else
        await sendFeedback({
          ...input,
          images: images.map(({ file }) => file),
        });
      onSent();
    } catch (error) {
      // Nội dung và ảnh vẫn còn trong biểu mẫu để gửi lại.
      setProblem(getErrorMessage(error));
      setIsSending(false);
    }
  };

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (errors.kind === undefined && errors.message === undefined) {
      if (!isSending) void send();
      return;
    }
    // Lỗi phải có trên trang trước khi focus tới, để được đọc cùng tên ô.
    flushSync(() => setHasSubmitted(true));
    if (errors.kind === undefined) messageRef.current?.focus();
    else kindRef.current?.querySelector("input")?.focus();
  };

  return (
    <form noValidate onSubmit={handleSubmit}>
      <VStack gap={5}>
        <RadioList
          ref={kindRef}
          label="Bạn muốn nói về"
          value={draft.kind ?? ""}
          onChange={(value) =>
            setDraft({
              ...draft,
              kind: feedbackKinds.find((kind) => kind === value) ?? null,
            })
          }
          status={toStatus(shown.kind)}
          controlClassName="report-reasons"
        >
          {feedbackKinds.map((kind) => (
            <RadioListItem
              key={kind}
              value={kind}
              label={feedbackKindLabels[kind]}
              className="report-reason"
            />
          ))}
        </RadioList>
        <TextArea
          ref={messageRef}
          label="Nội dung"
          description="Đừng ghi mật khẩu hay giấy tờ của bạn vào đây."
          aria-required
          placeholder="Bạn thấy gì, và muốn web đổi thế nào?"
          rows={5}
          maxLength={FEEDBACK_MAX}
          value={draft.message}
          onChange={(message) => setDraft({ ...draft, message })}
          status={toStatus(shown.message)}
        />
        <FeedbackImages
          value={images}
          isDisabled={isSending}
          onChange={setImages}
        />
        <p role="alert" className="empty:hidden">
          {problem}
        </p>
        <HStack gap={2} wrap="wrap" className="dialog-actions">
          <Button
            type="submit"
            isLoading={isSending}
            variant="primary"
            size="lg"
            label="Gửi góp ý"
          />
          <Button size="lg" label="Hủy" onClick={onCancel} />
        </HStack>
      </VStack>
    </form>
  );
}

function FeedbackSent({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);
  // Nút gửi vừa biến mất, nên phải đưa focus tới chỗ còn lại trong cửa sổ.
  useEffect(() => closeRef.current?.focus(), []);
  return (
    <VStack gap={5}>
      <Text as="p" role="status">
        Thư đã tới quản trị viên. Cảm ơn bạn đã góp ý cho VNUDocs.
      </Text>
      <HStack className="dialog-actions">
        <Button
          ref={closeRef}
          variant="primary"
          size="lg"
          label="Đóng"
          onClick={onClose}
        />
      </HStack>
    </VStack>
  );
}

/** Nút nhỏ ở chân trang. Khách bấm thì được mời đăng nhập. */
export function FeedbackButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const gate = useAccountGate({
    title: "Góp ý cho web",
    reason:
      "Gửi góp ý cần tài khoản email VNU, để thư tới đúng người và không bị gửi rác.",
  });
  const close = () => setIsOpen(false);
  return (
    <>
      <Button
        label="Góp ý cho web"
        icon={<ChatIcon className="size-5" />}
        aria-haspopup="dialog"
        onClick={() =>
          gate.guard(() => {
            setIsSent(false);
            setIsOpen(true);
          })
        }
        className="feedback-button"
      />
      <Dialog
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        purpose="form"
        width={640}
        maxHeight="var(--card-height)"
        padding={6}
        className="glass glass-dense floating-card"
      >
        <DialogContent
          title={isSent ? "Đã gửi góp ý" : "Góp ý cho web"}
          onOpenChange={setIsOpen}
        >
          {isSent ? (
            <FeedbackSent onClose={close} />
          ) : (
            isOpen && (
              <FeedbackForm onSent={() => setIsSent(true)} onCancel={close} />
            )
          )}
        </DialogContent>
      </Dialog>
      {gate.invite}
    </>
  );
}
