"use client";

import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { flushSync } from "react-dom";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { FileInput } from "@astryxdesign/core/FileInput";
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
import { documentTypeLabels } from "@/lib/labels";
import { searchCourses } from "@/lib/search";
import {
  canSubmitDocuments,
  type SubmissionInput,
} from "@/lib/session/own-documents";
import {
  getSubmissionErrors,
  submissionFields,
  type SubmissionDraft,
  type SubmissionField,
} from "@/lib/submission";
import type { Course, DocumentType } from "@/lib/types";
import {
  evidenceAccept,
  getEvidenceError,
  needsEvidence,
  wrongEvidenceType,
} from "@/lib/upload-files";
import { readAllFacts, unreadableFile } from "@/components/read-files";
import { FilePicker, type PickedFile } from "./file-picker";
import { ImageError, mergeImages } from "./merge-images";
import { useLeaveGuard } from "./use-leave-guard";

const documentTypes = Object.keys(documentTypeLabels) as DocumentType[];

interface CourseItem {
  id: string;
  label: string;
  auxiliaryData: { code: string };
}

const toCourseItem = ({ slug, name, code }: Course): CourseItem => ({
  id: slug,
  label: name,
  auxiliaryData: { code },
});

const createCourseSource = (
  courses: readonly Course[],
): SearchSource<CourseItem> => ({
  bootstrap: () => [],
  search: (query) => searchCourses(courses, query).map(toCourseItem),
});

export interface UploadFormProps {
  courses: readonly Course[];
  studyTerms: readonly string[];
  initial: Pick<
    SubmissionDraft,
    "title" | "type" | "courseSlug" | "studyTerm"
  >;
  /** Tệp của lần gửi trước, null khi là tài liệu mới. */
  previousFile: PickedFile | null;
  /** `merged` là PDF vừa ghép từ ảnh, null khi gửi tệp có sẵn. */
  onSubmit: (input: SubmissionInput, merged: Blob | null) => void;
}

export function UploadForm({
  courses,
  studyTerms,
  initial,
  previousFile,
  onSubmit,
}: UploadFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState<SubmissionDraft>({
    ...initial,
    hasRights: false,
    followsRules: false,
  });
  const [file, setFile] = useState(previousFile);
  const [evidence, setEvidence] = useState<File | null>(null);
  const [evidenceError, setEvidenceError] = useState<string>();
  // Chỉ báo lỗi sau lần gửi đầu tiên, từ đó lỗi đổi theo từng lần sửa.
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [notice, setNotice] = useState<string>();
  /** Số ảnh đã ghép xong, null khi không ghép. */
  const [mergedCount, setMergedCount] = useState<number | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const guard = useLeaveGuard(isDirty);
  const [courseSource] = useState(() => createCourseSource(courses));
  const mergeRef = useRef<AbortController>(null);
  useEffect(() => () => mergeRef.current?.abort(), []);

  const isMerging = mergedCount !== null;
  const imageCount = file?.kind === "images" ? file.images.length : 0;
  const course = courses.find(({ slug }) => slug === draft.courseSlug);
  const errors = getSubmissionErrors(draft, {
    hasFile: file !== null,
    hasEvidence: evidence !== null,
  });
  const getError = (name: SubmissionField) =>
    hasSubmitted ? errors[name] : undefined;

  const change = (next: Partial<SubmissionDraft>) => {
    setIsDirty(true);
    setDraft((current) => ({ ...current, ...next }));
  };

  const changeEvidence = async (next: File | File[] | null) => {
    const picked = Array.isArray(next) ? (next[0] ?? null) : next;
    if (picked === null) {
      // FileInput báo null cả khi bấm xóa lẫn khi tự loại tệp sai loại. Chưa có
      // tệp thì không có gì để xóa, nên đó là tệp bị loại.
      setEvidenceError(evidence === null ? wrongEvidenceType : undefined);
      setEvidence(null);
      return;
    }
    const [facts] = (await readAllFacts([picked])) ?? [];
    const error =
      facts === undefined ? unreadableFile : getEvidenceError(facts);
    setIsDirty(true);
    setEvidence(error === undefined ? picked : null);
    setEvidenceError(error);
  };

  const prepareFile = async (
    picked: PickedFile,
  ): Promise<{
    facts: Pick<SubmissionInput, "format" | "sizeBytes" | "pageCount">;
    merged: Blob | null;
  }> => {
    if (picked.kind === "kept") {
      const { format, sizeBytes, pageCount } = picked;
      return { facts: { format, sizeBytes, pageCount }, merged: null };
    }
    if (picked.kind === "single") {
      const { format, file: single } = picked;
      return {
        // Số trang của PDF có sẵn do máy chủ đếm.
        facts: { format, sizeBytes: single.size, pageCount: null },
        merged: null,
      };
    }
    const controller = new AbortController();
    mergeRef.current = controller;
    setMergedCount(0);
    const merged = await mergeImages(
      picked.images.map((image) => image.file),
      setMergedCount,
      controller.signal,
    );
    return {
      facts: {
        format: "pdf",
        sizeBytes: merged.size,
        pageCount: picked.images.length,
      },
      merged,
    };
  };

  const submit = async () => {
    if (isMerging) return;
    setNotice(undefined);
    const firstError = submissionFields.find(
      (name) => errors[name] !== undefined,
    );
    if (firstError !== undefined) {
      // Lỗi phải có trên trang trước khi focus tới, để được đọc cùng tên ô.
      flushSync(() => setHasSubmitted(true));
      formRef.current
        ?.querySelector<HTMLElement>(
          `[data-field="${firstError}"] :is(input:not([hidden]), button)`,
        )
        ?.focus();
      return;
    }
    const { title, type, courseSlug, studyTerm } = draft;
    if (file === null || type === null || courseSlug === null) return;
    if (!canSubmitDocuments) {
      setNotice("Tải tài liệu lên sẽ mở khi VNUDocs ra mắt.");
      return;
    }
    try {
      const { facts, merged } = await prepareFile(file);
      setIsDirty(false);
      onSubmit(
        { title: title.trim(), type, courseSlug, studyTerm, ...facts },
        merged,
      );
    } catch (error) {
      if (mergeRef.current?.signal.aborted) return;
      if (!(error instanceof ImageError)) console.error(error);
      setNotice(
        error instanceof ImageError
          ? error.message
          : "Chưa ghép được ảnh thành PDF. Ảnh của bạn vẫn còn đây, bấm Gửi duyệt để thử lại.",
      );
    } finally {
      setMergedCount(null);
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
          Chọn tệp
        </StepHeading>
        <div data-field="file">
          <FilePicker
            value={file}
            previous={previousFile}
            error={getError("file")}
            isDisabled={isMerging}
            onChange={(next) => {
              setIsDirty(true);
              setFile(next);
            }}
          />
        </div>
      </section>

      <section className="account-card">
        <StepHeading id="upload-details" number={2}>
          Mô tả
        </StepHeading>
        <div className="upload-fields">
          <div data-field="title">
            <TextInput
              aria-required
              label="Tên tài liệu"
              size="lg"
              value={draft.title}
              onChange={(title) => change({ title })}
              autoComplete="off"
              status={toStatus(getError("title"))}
            />
          </div>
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
                value={course === undefined ? null : toCourseItem(course)}
                onChange={(item) => change({ courseSlug: item?.id ?? null })}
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
        </div>
      </section>

      <section className="account-card">
        <StepHeading id="upload-rights" number={3}>
          Quyền chia sẻ
        </StepHeading>
        <Text as="p" display="block">
          Slide và đề thi cần thêm bằng chứng giảng viên hoặc trường đã cho phép
          chia sẻ công khai. Ghi chú bạn tự viết thì không cần.
        </Text>
        {needsEvidence(draft.type) && (
          <div data-field="evidence" className="mt-5">
            <FileInput
              aria-required
              label="Bằng chứng được phép chia sẻ"
              description="Ảnh hoặc PDF, ví dụ ảnh chụp email đồng ý. Chỉ ban quản trị xem được."
              placeholder="Chọn ảnh hoặc PDF"
              size="lg"
              width="100%"
              accept={evidenceAccept}
              value={evidence}
              onChange={(next) => void changeEvidence(next)}
              status={toStatus(evidenceError ?? getError("evidence"))}
            />
          </div>
        )}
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
              label="Tài liệu không vi phạm bản quyền, không phải đề thi bảo mật. Tôi chịu trách nhiệm nếu có tranh chấp."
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
        <div role="alert">
          {notice !== undefined && (
            <Banner status="warning" title={notice} className="mt-5" />
          )}
        </div>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          label="Gửi duyệt"
          isLoading={isMerging}
          className="mt-5 h-13.5 px-7.5 text-lg"
        />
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
