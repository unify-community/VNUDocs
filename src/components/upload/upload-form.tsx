"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { RadioList, RadioListItem } from "@astryxdesign/core/RadioList";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Typeahead, type SearchSource } from "@astryxdesign/core/Typeahead";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { toStatus } from "@/components/to-status";
import { formatFileSize } from "@/lib/format";
import { documentFormatLabels, documentTypeLabels } from "@/lib/labels";
import { api } from "@/lib/client-api";
import { useCallback } from "react";
import { useLoaded } from "@/components/use-loaded";
import { LoadError } from "@/components/load-error";
import { schoolCodes } from "@/lib/labels";
import { getErrorMessage, isApiError } from "@/lib/api-error";
import type { UploadOptions, UploadProgress } from "@/lib/document-upload";
import type { SubmissionInput } from "@/lib/session/own-documents";
import {
  getSubmissionErrors,
  submissionFields,
  suggestedTitle,
  type SubmissionDraft,
  type SubmissionField,
} from "@/lib/submission";
import type { Course, DocumentType } from "@/lib/types";
import { MAX_FILE_BYTES, MAX_FILE_LABEL } from "@/lib/upload-files";
import { focusField } from "@/components/focus-field";
import { useLeaveGuard } from "@/components/use-leave-guard";
import { FilePicker, type PickedFile } from "./file-picker";
import { ImageError, mergeImages } from "./merge-images";

const documentTypes = Object.keys(documentTypeLabels) as DocumentType[];

interface CourseItem {
  id: string;
  label: string;
  auxiliaryData: { code: string };
}

type Option = Pick<Course, "slug" | "code" | "name" | "school">;
const toCourseItem = ({ slug, name, code, school }: Option): CourseItem => ({
  id: slug,
  label: name,
  auxiliaryData: { code: code + " · " + schoolCodes[school] },
});
function createCourseSource(): SearchSource<CourseItem> {
  let controller: AbortController | undefined;
  return {
    bootstrap: () => [],
    cancel: () => controller?.abort(),
    async search(query) {
      controller?.abort();
      if (!query.trim()) return [];
      controller = new AbortController();
      const rows = await api.getCatalog<Option[]>(
        "courses/options?q=" + encodeURIComponent(query),
        controller.signal,
      );
      return rows.map(toCourseItem);
    },
  };
}

/** Tệp sẽ gửi, null khi gửi lại vì máy chủ giữ nguyên tệp cũ. */
export interface SubmittedFile {
  source: Blob;
  fileName: string;
  /** PDF vừa ghép từ nhiều ảnh. */
  isMerged: boolean;
}

export type KeptFile = Pick<
  SubmissionInput,
  "format" | "sizeBytes" | "pageCount"
>;

export interface UploadFormProps {
  studyTerms: readonly string[];
  initial: Pick<SubmissionDraft, "title" | "type" | "courseSlug" | "studyTerm">;
  /** Tệp của lần gửi trước, null khi là tài liệu mới. */
  keptFile: KeptFile | null;
  /** Ném lỗi thì biểu mẫu giữ nguyên tệp và nội dung để gửi lại. */
  onSubmit: (
    input: SubmissionInput,
    file: SubmittedFile | null,
    options: UploadOptions,
  ) => Promise<void>;
}

export function UploadForm(props: UploadFormProps) {
  const slug = props.initial.courseSlug;
  return slug ? (
    <SelectedCourse key={slug} slug={slug} form={props} />
  ) : (
    <ReadyForm {...props} selected={null} />
  );
}
function SelectedCourse({
  slug,
  form,
}: {
  slug: string;
  form: UploadFormProps;
}) {
  const loaded = useLoaded(
    useCallback(
      (signal: AbortSignal) =>
        api.getCatalog<Option[]>(
          "courses/options?slug=" + encodeURIComponent(slug),
          signal,
        ),
      [slug],
    ),
  );
  if (loaded.status === "loading") return <Text>Đang tải môn học…</Text>;
  if (loaded.status === "failed")
    return <LoadError error={loaded.error} onRetry={loaded.retry} />;
  const selected = loaded.value[0];
  return (
    <ReadyForm
      {...form}
      initial={{ ...form.initial, courseSlug: selected?.slug ?? null }}
      selected={selected ? toCourseItem(selected) : null}
    />
  );
}
function ReadyForm({
  selected,
  studyTerms,
  initial,
  keptFile,
  onSubmit,
}: UploadFormProps & { selected: CourseItem | null }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [fields, setDraft] = useState<SubmissionDraft>({
    ...initial,
    hasRights: false,
    followsRules: false,
  });
  const [file, setFile] = useState<PickedFile | null>(null);
  // Chỉ báo lỗi sau lần gửi đầu tiên, từ đó lỗi đổi theo từng lần sửa.
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [existingId, setExistingId] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [asksConsent, setAsksConsent] = useState(false);
  const hasConsents = fields.hasRights && fields.followsRules;
  /** Số ảnh đã ghép xong, null khi không ghép. */
  const [mergedCount, setMergedCount] = useState<number | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const guard = useLeaveGuard(isDirty);
  const [courseSource] = useState(createCourseSource);
  /** null khi chưa gửi. */
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const sendRef = useRef<AbortController>(null);
  useEffect(() => () => sendRef.current?.abort(), []);
  /** Ghép ảnh tốn thời gian, nên gửi lại thì dùng PDF vừa ghép. */
  const mergedRef = useRef<{ images: unknown; pdf: Blob }>(null);

  const isMerging = mergedCount !== null;
  const isBusy = isMerging || progress !== null;
  const imageCount = file?.kind === "images" ? file.images.length : 0;
  const [course, setCourse] = useState(selected);
  const [manual, setManual] = useState(Boolean(initial.title));
  const automatic = suggestedTitle(
    fields.type,
    course?.label,
    fields.studyTerm,
  );
  const draft = { ...fields, title: manual ? fields.title : automatic };
  const errors = getSubmissionErrors(draft, {
    hasFile: keptFile !== null || file !== null,
  });
  const getError = (name: SubmissionField) =>
    hasSubmitted ? errors[name] : undefined;

  const change = (next: Partial<SubmissionDraft>) => {
    setIsDirty(true);
    setDraft((current) => ({ ...current, ...next }));
  };

  const prepareFile = async (
    picked: PickedFile,
    signal: AbortSignal,
  ): Promise<{
    facts: Pick<SubmissionInput, "format" | "sizeBytes" | "pageCount">;
    submitted: SubmittedFile;
  }> => {
    if (picked.kind === "single") {
      const { format, file: single } = picked;
      return {
        // Số trang của PDF có sẵn do máy chủ đếm.
        facts: { format, sizeBytes: single.size, pageCount: null },
        submitted: { source: single, fileName: single.name, isMerged: false },
      };
    }
    let merged =
      mergedRef.current?.images === picked.images
        ? mergedRef.current.pdf
        : null;
    if (merged === null) {
      setMergedCount(0);
      merged = await mergeImages(
        picked.images.map((image) => image.file),
        setMergedCount,
        signal,
      ).finally(() => setMergedCount(null));
      mergedRef.current = { images: picked.images, pdf: merged };
    }
    if (merged.size > MAX_FILE_BYTES) {
      throw new ImageError(
        `PDF ghép từ ảnh nặng hơn ${MAX_FILE_LABEL}. Bớt ảnh hoặc giảm dung lượng ảnh rồi gửi lại.`,
      );
    }
    return {
      facts: {
        format: "pdf",
        sizeBytes: merged.size,
        pageCount: picked.images.length,
      },
      submitted: {
        source: merged,
        fileName: "anh-da-ghep.pdf",
        isMerged: true,
      },
    };
  };

  const submit = async () => {
    if (isBusy) return;
    setNotice(undefined);
    setExistingId(undefined);
    // Chưa đồng ý đủ hai điều thì nhắc việc này trước mọi lỗi khác.
    if (!hasConsents) {
      setAsksConsent(true);
      focusField(
        formRef.current,
        draft.hasRights ? "followsRules" : "hasRights",
        () => setHasSubmitted(true),
      );
      return;
    }
    const firstError = submissionFields.find(
      (name) => errors[name] !== undefined,
    );
    if (firstError !== undefined) {
      focusField(formRef.current, firstError, () => setHasSubmitted(true));
      return;
    }
    const { title, type, courseSlug, studyTerm } = draft;
    if (type === null || courseSlug === null) return;
    const controller = new AbortController();
    const { signal } = controller;
    sendRef.current = controller;
    let facts, submitted;
    try {
      if (keptFile !== null) facts = keptFile;
      else if (file !== null) {
        ({ facts, submitted } = await prepareFile(file, signal));
      } else return;
    } catch (error) {
      if (signal.aborted) return;
      if (!(error instanceof ImageError)) console.error(error);
      setNotice(
        error instanceof ImageError
          ? error.message
          : "Chưa ghép được ảnh thành PDF. Ảnh của bạn vẫn còn đây, bấm Gửi duyệt để thử lại.",
      );
      return;
    }
    setProgress({ step: "checking" });
    try {
      const { format, sizeBytes, pageCount } = facts;
      await onSubmit(
        {
          title: title.trim(),
          type,
          courseSlug,
          studyTerm,
          format,
          sizeBytes,
          pageCount,
        },
        submitted ?? null,
        { signal, onProgress: setProgress },
      );
      setIsDirty(false);
    } catch (error) {
      if (isApiError(error, "FILE_PUBLISHED"))
        setExistingId(error.publicDocumentId);
      setNotice(
        signal.aborted
          ? "Đã hủy. Tệp và phần bạn nhập vẫn còn đây."
          : getErrorMessage(error),
      );
    } finally {
      setProgress(null);
    }
  };

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event: SubmitEvent) => {
        event.preventDefault();
        void submit();
      }}
      className="upload-form"
    >
      <section className="account-card">
        <StepHeading id="upload-file" number={1}>
          {keptFile === null ? "Chọn tệp" : "Tệp đã gửi"}
        </StepHeading>
        <div data-field="file">
          {keptFile === null ? (
            <FilePicker
              value={file}
              error={getError("file")}
              isDisabled={isBusy}
              onChange={(next) => {
                setIsDirty(true);
                setFile(next);
              }}
            />
          ) : (
            <KeptFileNote file={keptFile} />
          )}
        </div>
      </section>

      <section className="account-card">
        <StepHeading id="upload-details" number={2}>
          Mô tả
        </StepHeading>
        <div className="upload-fields">
          <div data-field="type">
            <RadioList
              aria-required
              label="Loại"
              orientation="horizontal"
              value={draft.type ?? ""}
              onChange={(value) =>
                change({
                  type: documentTypes.find((type) => type === value) ?? null,
                })
              }
              status={toStatus(getError("type"))}
              controlClassName="type-choices"
            >
              {documentTypes.map((type) => (
                <RadioListItem
                  key={type}
                  value={type}
                  label={documentTypeLabels[type]}
                  className="type-choice"
                />
              ))}
            </RadioList>
          </div>
          <div className="setup-pair">
            <div data-field="course">
              <Typeahead
                aria-required
                label="Môn học"
                description="Gõ tên, mã hoặc tên tắt."
                size="lg"
                width="100%"
                placeholder="Mạng máy tính"
                searchSource={courseSource}
                value={course}
                debounceMs={250}
                onChange={(item) => {
                  setCourse(item);
                  change({ courseSlug: item?.id ?? null });
                }}
                emptySearchText="Không có môn nào khớp. Thử mã môn hoặc tên ngắn hơn."
                renderItem={(item) => <CourseOption item={item} />}
                status={toStatus(getError("course"))}
              />
            </div>
            <Selector
              label="Kỳ học"
              description="Không bắt buộc."
              placeholder="Chọn kỳ học"
              size="lg"
              width="100%"
              presentation="adaptive"
              hasClear
              options={studyTerms.map((term) => ({ value: term, label: term }))}
              value={draft.studyTerm}
              onChange={(studyTerm) => change({ studyTerm })}
            />
          </div>
          <div data-field="title">
            <TextInput
              aria-required
              label="Tên tài liệu"
              size="lg"
              value={draft.title}
              description="Tên được điền theo loại tài liệu, môn và kỳ học. Bạn có thể sửa lại."
              onChange={(title) => {
                setManual(true);
                change({ title });
              }}
              autoComplete="off"
              status={toStatus(getError("title"))}
            />
            {manual && automatic && automatic !== draft.title && (
              <Button
                label="Dùng tên tự động"
                variant="secondary"
                onClick={() => {
                  setManual(false);
                  setIsDirty(true);
                }}
              />
            )}
          </div>
        </div>
      </section>

      <section className="account-card">
        <StepHeading id="upload-rights" number={3}>
          Quyền chia sẻ
        </StepHeading>
        <Text as="p" display="block">
          Slide và đề thi chỉ đăng được khi giảng viên hoặc trường đã cho phép
          chia sẻ công khai. Ghi chú bạn tự viết thì không cần xin phép. VNUDocs
          không nhận tài liệu do AI tạo ra. VNUDocs chỉ là bên đứng giữa, không
          chịu trách nhiệm thay cho người đăng.
        </Text>
        <div className="setup-consents mt-5">
          <div data-field="hasRights">
            <CheckboxInput
              aria-required
              label="Tôi có quyền chia sẻ tài liệu này công khai"
              value={draft.hasRights}
              onChange={(hasRights) => change({ hasRights })}
              status={toStatus(getError("hasRights"))}
            />
          </div>
          <div data-field="followsRules">
            <CheckboxInput
              aria-required
              label="Tài liệu không vi phạm bản quyền, không phải đề thi bảo mật và không do AI tạo ra. Nếu có khiếu nại, tôi tự chịu trách nhiệm và tự xử lý."
              value={draft.followsRules}
              onChange={(followsRules) => change({ followsRules })}
              status={toStatus(getError("followsRules"))}
            />
            <Link
              href="/guidelines"
              target="_blank"
              weight="semibold"
              hasUnderline
              className="setup-read"
            >
              Đọc Quy tắc cộng đồng
            </Link>
          </div>
        </div>
        {isMerging && (
          <div className="mt-5">
            <ProgressBar
              label="Đang ghép ảnh thành PDF"
              value={mergedCount}
              max={imageCount}
              hasValueLabel
              formatValueLabel={(value, max) => `${value} trên ${max} ảnh`}
            />
          </div>
        )}
        {progress !== null && <SendProgress progress={progress} />}
        <div role="alert">
          {existingId && (
            <Link href={`/documents/${encodeURIComponent(existingId)}`}>
              Xem tài liệu đã đăng
            </Link>
          )}
          {asksConsent && !hasConsents ? (
            <Banner
              status="warning"
              title="Bạn cần đồng ý với cả 2 điều trên thì mới gửi duyệt được."
              className="mt-5"
            />
          ) : (
            notice !== undefined && (
              <Banner status="warning" title={notice} className="mt-5" />
            )
          )}
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          label="Gửi duyệt"
          isLoading={isBusy}
          className={`mt-5 h-13.5 px-7.5 text-lg max-sm:w-full ${hasConsents ? "" : "opacity-50"}`}
        />
        {(isMerging || progress?.step === "sending") && (
          <Button
            size="lg"
            label="Hủy gửi"
            onClick={() => {
              setNotice("Đã hủy. Tệp và phần bạn nhập vẫn còn đây.");
              sendRef.current?.abort();
            }}
            className="mt-5 ml-2 h-13.5 px-5"
          />
        )}
      </section>

      <ConfirmDialog
        isOpen={guard.isAsking}
        onClose={guard.stay}
        title="Rời trang này?"
        confirmLabel="Rời trang"
        cancelLabel="Ở lại"
        onConfirm={guard.leave}
      >
        <Text as="p">Tệp đã chọn và phần bạn vừa nhập sẽ mất.</Text>
      </ConfirmDialog>
    </form>
  );
}

const toPercent = (value: number) => `${Math.round(value * 100)}%`;

function SendProgress({ progress }: { progress: UploadProgress }) {
  const isSending = progress.step === "sending";
  return (
    <div className="mt-5">
      <ProgressBar
        label={isSending ? "Đang tải tệp lên" : "Đang kiểm tra tệp"}
        value={isSending ? progress.fraction : 1}
        max={1}
        isIndeterminate={!isSending}
        hasValueLabel
        formatValueLabel={toPercent}
      />
    </div>
  );
}

/** Gửi lại thì máy chủ dùng đúng tệp cũ, không nhận tệp mới. */
function KeptFileNote({ file }: { file: KeptFile }) {
  return (
    <div className="picked-file">
      <div className="min-w-0">
        <Text as="p" display="block" weight="semibold">
          Đang giữ tệp đã gửi
        </Text>
        <Text as="p" display="block" color="secondary">
          {documentFormatLabels[file.format]}
          {file.pageCount !== null && `, ${file.pageCount} trang`},{" "}
          {formatFileSize(file.sizeBytes)}. Bạn sửa được phần mô tả. Muốn đổi
          tệp thì gửi thành tài liệu mới.
        </Text>
      </div>
      <Button size="lg" label="Gửi tài liệu mới" href="/upload" />
    </div>
  );
}

function StepHeading({
  id,
  number,
  children,
}: {
  id: string;
  number: number;
  children: string;
}) {
  return (
    <div className="upload-step">
      <span aria-hidden className="upload-number">
        {number}
      </span>
      <Heading level={2} id={id} className="upload-heading">
        {children}
      </Heading>
    </div>
  );
}

function CourseOption({ item }: { item: CourseItem }) {
  return (
    <span className="block py-1">
      <Text display="block" wordBreak="break-word">
        {item.label}
      </Text>
      <Text type="supporting" display="block">
        {item.auxiliaryData.code}
      </Text>
    </span>
  );
}
