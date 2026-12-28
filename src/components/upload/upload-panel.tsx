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
import { LoadError } from "@/components/load-error";
import { resubmitDocument } from "@/lib/client-api";
import {
  createDocumentUploader,
  type UploadOptions,
} from "@/lib/document-upload";
import { isMockMode } from "@/lib/session/mock-mode";
import { submitDocument } from "@/lib/session/own-documents";
import type { Course } from "@/lib/types";
import { UploadForm, type UploadFormProps } from "./upload-form";
import { useRejectedContribution } from "./use-own-contribution";
import { pokeConfetti } from "@/components/motion/play-props";

interface UploadPanelProps {
  courses: readonly Course[];
  studyTerms: readonly string[];
}

interface SentDocument {
  title: string;
  /** Địa chỉ tạm của PDF vừa ghép, chỉ mở được ở tab này. */
  mergedUrl: string | null;
  /** Kho đã có một tệp giống hệt. */
  isDuplicate: boolean;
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
        keptFile={null}
        onSubmit={async () => undefined}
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
  const [upload] = useState(createDocumentUploader);
  const mergedUrl = sent?.mergedUrl ?? null;
  useEffect(() => {
    if (mergedUrl !== null) return () => URL.revokeObjectURL(mergedUrl);
  }, [mergedUrl]);

  const send = async (
    input: Parameters<UploadFormProps["onSubmit"]>[0],
    file: Parameters<UploadFormProps["onSubmit"]>[1],
    options: UploadOptions,
    keptTags: readonly string[] = [],
  ) => {
    let isDuplicate = false;
    if (isMockMode) submitDocument(userId, input, file, editId ?? undefined);
    else {
      const { title, type, courseSlug, studyTerm, pageCount } = input;
      const metadata = {
        title,
        type,
        courseSlug,
        copyright: true,
        ...(studyTerm !== null && { studyTerm }),
        ...(pageCount !== null && { pageCount }),
      };
      if (editId !== null) {
        // Máy chủ thay cả bộ từ khóa, nên phải gửi lại những từ đang có.
        await resubmitDocument(editId, { ...metadata, tags: [...keptTags] });
      } else if (file !== null) {
        ({ isDuplicate } = await upload(
          file.source,
          file.fileName,
          metadata,
          options,
        ));
      }
    }
    setSent({
      isDuplicate,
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
  if (editId !== null) {
    return (
      <EditForm
        courses={courses}
        studyTerms={studyTerms}
        onSubmit={send}
        documentId={editId}
      />
    );
  }
  // Chỉ nhận slug có thật.
  const course = courses.find(({ slug }) => slug === courseSlug);
  return (
    <UploadForm
      {...form}
      initial={{ ...emptyDraft, courseSlug: course?.slug ?? null }}
      keptFile={null}
    />
  );
}

/** Chỉ mở với tài liệu bị từ chối của chính người đang đăng nhập. */
function EditForm({
  documentId,
  onSubmit,
  ...form
}: Pick<UploadFormProps, "courses" | "studyTerms"> & {
  documentId: string;
  onSubmit: (
    ...args: [
      ...Parameters<UploadFormProps["onSubmit"]>,
      keptTags: readonly string[] | undefined,
    ]
  ) => Promise<void>;
}) {
  const loaded = useRejectedContribution(documentId);
  if (loaded.status === "loading") {
    return <UploadPanelFallback {...form} />;
  }
  if (loaded.status === "failed") {
    return (
      <div className="account-card">
        <LoadError error={loaded.error} onRetry={loaded.retry} />
      </div>
    );
  }
  const contribution = loaded.value;
  if (contribution === null) {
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
  if (daysUntilDeletion === 0) {
    return (
      <div className="account-card">
        <EmptyState
          headingLevel={2}
          title="Tệp cũ đã bị xóa"
          description="Tệp bị từ chối chỉ được giữ 30 ngày. Bạn gửi thành tài liệu mới nhé."
          actions={<Button size="lg" label="Gửi tài liệu mới" href="/upload" />}
        />
      </div>
    );
  }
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
        keptFile={document}
        onSubmit={(...args) => onSubmit(...args, document.tags)}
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
      <CatWalk {...pokeConfetti} className="upload-sent-cat" />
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
      {sent.isDuplicate && (
        <Text as="p" display="block" color="secondary" className="mt-2">
          VNUDocs đã có một tệp giống hệt, nên bài này có thể bị từ chối vì
          trùng.
        </Text>
      )}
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
