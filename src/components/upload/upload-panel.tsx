"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { RequireAccount } from "@/components/account/require-account";
import { CatWalk } from "@/components/illustrations/cats";
import { LoadingCopy } from "@/components/loading-copy";
import { burstConfetti } from "@/components/motion/confetti";
import { stripSamplePrefix } from "@/lib/format";
import {
  submitDocument,
  useContributions,
  type SubmissionInput,
} from "@/lib/session/own-documents";
import type { Course } from "@/lib/types";
import type { PickedFile } from "./file-picker";
import {
  UploadForm,
  type SubmittedFile,
  type UploadFormProps,
} from "./upload-form";

interface UploadPanelProps {
  courses: Course[];
  studyTerms: string[];
}

interface SentDocument {
  title: string;
  /** Địa chỉ tạm của PDF vừa ghép, chỉ mở được ở tab này. */
  mergedUrl: string | null;
}

const emptyDraft: UploadFormProps["initial"] = {
  title: "",
  type: null,
  courseSlug: null,
  studyTerm: null,
};

export function UploadPanelFallback(props: UploadPanelProps) {
  return (
    <LoadingCopy>
      <UploadForm
        {...props}
        initial={emptyDraft}
        previousFile={null}
        onSubmit={() => undefined}
      />
    </LoadingCopy>
  );
}

/** Phải nằm trong Suspense. */
export function UploadPanel(props: UploadPanelProps) {
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const courseSlug = searchParams.get("course");
  return (
    <RequireAccount fallback={<UploadPanelFallback {...props} />}>
      {({ user }) => (
        <UploadFlow
          // Đổi sang tài liệu khác thì bắt đầu lại từ đầu.
          key={`${user.id}:${editId}:${courseSlug}`}
          {...props}
          userId={user.id}
          editId={editId}
          courseSlug={courseSlug}
        />
      )}
    </RequireAccount>
  );
}

function UploadFlow({
  courses,
  studyTerms,
  userId,
  editId,
  courseSlug,
}: UploadPanelProps & {
  userId: string;
  editId: string | null;
  courseSlug: string | null;
}) {
  const router = useRouter();
  const [sent, setSent] = useState<SentDocument | null>(null);
  const mergedUrl = sent?.mergedUrl ?? null;
  useEffect(() => {
    if (mergedUrl !== null) return () => URL.revokeObjectURL(mergedUrl);
  }, [mergedUrl]);

  const send = (input: SubmissionInput, file: SubmittedFile | null) => {
    submitDocument(userId, input, file, editId ?? undefined);
    setSent({
      title: input.title,
      mergedUrl: file?.isMerged ? URL.createObjectURL(file.source) : null,
    });
    window.scrollTo({ top: 0 });
  };

  if (sent !== null) {
    return (
      <SentMessage
        sent={sent}
        onRestart={() => {
          setSent(null);
          router.replace("/upload");
        }}
      />
    );
  }

  const form = { courses, studyTerms, onSubmit: send };
  if (editId !== null) return <EditForm {...form} documentId={editId} />;
  // Chỉ nhận slug có thật.
  const course = courses.find(({ slug }) => slug === courseSlug);
  return (
    <UploadForm
      {...form}
      initial={{ ...emptyDraft, courseSlug: course?.slug ?? null }}
      previousFile={null}
    />
  );
}

/** Chỉ mở với tài liệu bị từ chối của chính người đang đăng nhập. */
function EditForm({
  documentId,
  ...form
}: Pick<UploadFormProps, "courses" | "studyTerms" | "onSubmit"> & {
  documentId: string;
}) {
  const contribution = useContributions().find(
    ({ document }) => document.id === documentId,
  );
  if (contribution?.document.status !== "rejected") {
    return (
      <div className="account-card">
        <EmptyState
          headingLevel={2}
          title="Không sửa được tài liệu này"
          description="Chỉ sửa được tài liệu bị từ chối của chính bạn. Tài liệu đang chờ duyệt thì đợi kết quả trước."
          actions={<Button size="lg" label="Mở tủ tài liệu" href="/library" />}
        />
      </div>
    );
  }

  const { document, daysUntilDeletion } = contribution;
  const { title, type, courseSlug, studyTerm } = document;
  // Quá hạn giữ thì tệp cũ đã bị xóa.
  const isFileKept = daysUntilDeletion === null || daysUntilDeletion > 0;
  const previousFile: PickedFile | null = isFileKept
    ? {
        kind: "kept",
        format: document.format,
        sizeBytes: document.sizeBytes,
        pageCount: document.pageCount,
      }
    : null;
  return (
    <div className="upload-form">
      {document.rejectionReason !== null && (
        <section className="reject-note">
          <Heading level={2} className="text-lg">
            Lý do bị từ chối
          </Heading>
          <Text as="p" display="block">
            {stripSamplePrefix(document.rejectionReason)}
          </Text>
        </section>
      )}
      <UploadForm
        {...form}
        initial={{
          title: stripSamplePrefix(title),
          type,
          courseSlug,
          studyTerm,
        }}
        previousFile={previousFile}
      />
    </div>
  );
}

function SentMessage({
  sent,
  onRestart,
}: {
  sent: SentDocument;
  onRestart: () => void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = headingRef.current;
    if (heading === null) return;
    // Biểu mẫu vừa biến mất, nên đưa focus tới câu báo kết quả.
    heading.focus({ preventScroll: true });
    burstConfetti(heading);
  }, []);
  return (
    <section className="account-card upload-sent">
      <CatWalk data-poke="confetti" className="upload-sent-cat" />
      <Heading
        ref={headingRef}
        level={2}
        tabIndex={-1}
        className="text-2xl outline-none"
      >
        Đã gửi, chờ duyệt
      </Heading>
      <Text as="p" display="block" wordBreak="break-word" className="mt-2">
        “{sent.title}” sẽ hiện công khai và có điểm sau khi được duyệt.
      </Text>
      <HStack gap={2} wrap="wrap" hAlign="center" className="mt-6">
        <Button
          variant="primary"
          size="lg"
          label="Xem trong tủ tài liệu"
          href="/library"
        />
        <Button size="lg" label="Gửi tài liệu khác" onClick={onRestart} />
        {sent.mergedUrl !== null && (
          <Button
            variant="ghost"
            size="lg"
            label="Mở PDF đã ghép"
            href={sent.mergedUrl}
            target="_blank"
            as="a"
          />
        )}
      </HStack>
    </section>
  );
}
