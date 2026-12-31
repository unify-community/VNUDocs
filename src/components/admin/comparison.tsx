"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { DocumentViewer } from "@/components/documents/document-viewer";
import { useLoaded } from "@/components/use-loaded";
import { api, getAllPages } from "@/lib/client-api";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import {
  comparisonTerm,
  comparisonTermLabel,
  matchingDocuments,
  type Candidate,
} from "@/lib/comparison";
import type { DocumentView } from "@/lib/data";
import { schoolCodes } from "@/lib/labels";

type Props = {
  source: DocumentView;
  busy: boolean;
  onReview: () => void;
  onReject: () => void;
  onToggle: (open: boolean) => void;
};
const statusLabel = (row: Candidate) =>
  row.status === "published" ? "Đã duyệt" : "Chờ duyệt";
export function Comparison(props: Props) {
  const { source } = props;
  const load = useCallback(
    async (signal: AbortSignal) => {
      const pages = await Promise.all(
        ["published", "pending"].map((status) =>
          getAllPages<Candidate>((page) =>
            api.get<Candidate[]>(
              `documents?courseSlug=${encodeURIComponent(source.courseSlug)}&status=${status}&${page}`,
              signal,
            ),
          ),
        ),
      );
      return pages.flat();
    },
    [source.courseSlug],
  );
  const data = useLoaded(load);
  const term = comparisonTerm(source.studyTerm);
  const [same, setSame] = useState(Boolean(term.text));
  const [index, setIndex] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const rows =
    data.status === "ready" ? matchingDocuments(source, data.value, same) : [];
  const close = () => {
    setIndex(null);
    props.onToggle(false);
  };
  return (
    <section className="admin-card grid gap-3" aria-label="Tài liệu đối chiếu">
      <Heading level={3} className="admin-card-title">
        Tài liệu cùng môn
        {data.status === "ready" ? " (" + rows.length + ")" : ""}
      </Heading>
      <p>
        {schoolCodes[source.course.school]} · {source.course.code}
      </p>
      {term.text && (
        <CheckboxInput
          label={term.yearOnly ? "Chỉ xem cùng năm học" : "Chỉ xem cùng kỳ học"}
          value={same}
          onChange={(v) => {
            setSame(v);
            setExpanded(false);
          }}
        />
      )}
      {same && term.year && !term.yearOnly && (
        <small>Bài cùng năm chưa rõ học kỳ được xếp sau bài trùng kỳ.</small>
      )}
      {data.status === "loading" && <p role="status">Đang tìm tài liệu…</p>}
      {data.status === "failed" && (
        <Button label="Thử tải lại danh sách" onClick={data.retry} />
      )}
      {data.status === "ready" && !rows.length && (
        <p>
          {same
            ? "Chưa có bài phù hợp. Bỏ chọn bộ lọc để xem tất cả các kỳ."
            : "Chưa có tài liệu khác cùng loại."}
        </p>
      )}
      <ol className="grid gap-4 max-h-96 overflow-auto">
        {rows.slice(0, expanded ? rows.length : 3).map((row, i) => (
          <li key={row.id} className="grid gap-1 break-words">
            <strong>{stripSamplePrefix(row.title)}</strong>
            <small>
              {statusLabel(row)} · {comparisonTermLabel(row.studyTerm)} ·{" "}
              {formatDate(row.uploadedAt)}
            </small>
            <Button
              label="Đối chiếu"
              variant="secondary"
              aria-haspopup="dialog"
              onClick={() => {
                setIndex(i);
                props.onToggle(true);
              }}
            />
          </li>
        ))}
      </ol>
      {rows.length > 3 && (
        <Button
          label={expanded ? "Thu gọn" : "Xem tất cả (" + rows.length + ")"}
          onClick={() => setExpanded(!expanded)}
        />
      )}
      {index !== null && rows[index] && (
        <CompareDialog
          {...props}
          rows={rows}
          index={index}
          move={setIndex}
          close={close}
        />
      )}
    </section>
  );
}

function CompareDialog({
  source,
  busy,
  onReview,
  onReject,
  rows,
  index,
  move,
  close,
}: Props & {
  rows: Candidate[];
  index: number;
  move: (i: number) => void;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [right, setRight] = useState(false);
  useEffect(() => {
    const el = ref.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  const other = rows[index];
  const step = (n: number) => {
    move((index + n + rows.length) % rows.length);
    setRight(true);
  };
  return (
    <dialog
      ref={ref}
      aria-label="Đối chiếu tài liệu"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none overflow-auto bg-background text-inherit p-4 backdrop:bg-black/50 glass glass-dense"
      onKeyDown={(e) => {
        if (
          e.defaultPrevented ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement
        )
          return;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
    >
      <header className="flex flex-wrap items-center gap-3 pb-4">
        <Button label="Quay lại" variant="secondary" onClick={close} />
        <strong className="mr-auto">
          Đối chiếu · {schoolCodes[source.course.school]} · {source.course.code}
        </strong>
        <Button
          label="Trước"
          isDisabled={rows.length < 2}
          onClick={() => step(-1)}
        />
        <output>
          {index + 1} / {rows.length}
        </output>
        <Button
          label="Tiếp"
          isDisabled={rows.length < 2}
          onClick={() => step(1)}
        />
      </header>
      <nav aria-label="Chọn bản xem" className="flex gap-2 pb-3 lg:hidden">
        <Button
          label="Bài đang duyệt"
          variant={right ? "secondary" : "primary"}
          onClick={() => setRight(false)}
        />
        <Button
          label="Bài đối chiếu"
          variant={right ? "primary" : "secondary"}
          onClick={() => setRight(true)}
        />
      </nav>
      <main className="grid gap-4 lg:grid-cols-2">
        {[source, other].map((item, i) => (
          <section
            key={item.id}
            className={`admin-card min-w-0 gap-3 flex-col lg:flex ${right === (i === 1) ? "flex" : "hidden"}`}
          >
            <small>
              {i === 0 ? "Bài đang duyệt" : statusLabel(item)} ·{" "}
              {comparisonTermLabel(item.studyTerm)} ·{" "}
              {formatDate(item.uploadedAt)}
            </small>
            <Heading level={3} className="admin-card-title">
              {stripSamplePrefix(item.title)}
            </Heading>
            <DocumentViewer
              document={{
                ...item,
                extension:
                  i === 0
                    ? source.extension
                    : item.format === "pdf"
                      ? "pdf"
                      : null,
              }}
            />
          </section>
        ))}
      </main>
      <footer className="sticky bottom-0 glass glass-dense flex flex-wrap justify-end gap-2 p-3">
        <Button
          label="Từ chối bài đang duyệt"
          variant="caution"
          isDisabled={busy}
          onClick={() => {
            close();
            onReject();
          }}
        />
        <Button
          label="Kiểm tra trước khi duyệt"
          variant="primary"
          isLoading={busy}
          onClick={() => {
            close();
            onReview();
          }}
        />
      </footer>
    </dialog>
  );
}
