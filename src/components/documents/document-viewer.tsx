"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import type { DocumentFile } from "@/lib/document-file";
import { decodeText } from "@/lib/document-text";
import { documentFormatLabels } from "@/lib/labels";
import type { DocumentFormat } from "@/lib/types";
import type { DownloadableDocument } from "./download-button";
import {
  FileError,
  readDocumentFile,
  type FileProblem,
} from "./read-document-file";
import { MinusIcon, PlusIcon } from "./viewer-icons";
import { PageField, ViewerLoading, ViewerProblem } from "./viewer-parts";

const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;

/** Mỗi định dạng là một gói riêng, chỉ tải khi mở tài liệu loại đó. */
const loadView = {
  pdf: () => import("./pdf-view"),
  markdown: () => import("./markdown-view"),
  code: () => import("./code-view"),
} satisfies Record<DocumentFormat, () => Promise<unknown>>;
const PdfView = lazy(loadView.pdf);
const MarkdownView = lazy(loadView.markdown);
const CodeView = lazy(loadView.code);

type FileState =
  | { status: "loading"; progress: number | null }
  | { status: "ready"; bytes: Uint8Array<ArrayBuffer> }
  | { status: "problem"; problem: FileProblem };

const initialState: FileState = { status: "loading", progress: null };

/** Tải tệp cùng lúc với phần mã để hiện nó. */
function useFileBytes(file: DocumentFile | null, format: DocumentFormat) {
  const [state, setState] = useState<FileState>(initialState);
  const [attempt, setAttempt] = useState(0);
  const source = file?.source;
  useEffect(() => {
    if (source === undefined) return;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      readDocumentFile(source, signal, (progress) =>
        setState({ status: "loading", progress }),
      ),
      loadView[format]().catch(() => {
        throw new FileError("network");
      }),
    ]).then(
      ([bytes]) => {
        if (!signal.aborted) setState({ status: "ready", bytes });
      },
      (error: unknown) => {
        if (signal.aborted) return;
        setState({
          status: "problem",
          problem: error instanceof FileError ? error.problem : "broken",
        });
      },
    );
    return () => controller.abort();
  }, [source, format, attempt]);

  const fail = (problem: FileProblem) =>
    setState({ status: "problem", problem });
  const retry = () => {
    setState(initialState);
    setAttempt(attempt + 1);
  };
  const shown: FileState =
    source === undefined ? { status: "problem", problem: "missing" } : state;
  return { state: shown, fail, retry };
}

function subscribeFullscreen(listener: () => void) {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
}

/** iPhone không cho một phần tử chiếm toàn màn hình, nên trải khung ra bằng CSS. */
function useFullscreen(ref: React.RefObject<HTMLElement | null>) {
  const [isFilling, setIsFilling] = useState(false);
  const isNative = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null,
    () => false,
  );
  const toggle = () => {
    if (isFilling) setIsFilling(false);
    else if (isNative) document.exitFullscreen().catch(() => undefined);
    else if (document.fullscreenEnabled) {
      ref.current?.requestFullscreen().catch(() => setIsFilling(true));
    } else setIsFilling(true);
  };
  return { isFilling, isFullscreen: isNative || isFilling, toggle };
}

const canScrollSideways = (element: HTMLElement) =>
  element.scrollWidth > element.clientWidth;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));

/** Chữ của Markdown và code. Mức thu phóng là cỡ chữ, bề ngang giữ nguyên. */
function TextContent({
  bytes,
  document,
  fileName,
  onRetry,
}: {
  bytes: Uint8Array;
  document: DownloadableDocument;
  fileName: string;
  onRetry: () => void;
}) {
  const [content] = useState(() => decodeText(bytes));
  if (content === null) {
    return (
      <ViewerProblem
        problem="unsupported"
        document={document}
        onRetry={onRetry}
      />
    );
  }
  const View = document.format === "code" ? CodeView : MarkdownView;
  return (
    <div className="viewer-paper text-paper">
      {content.text.trim() === "" ? (
        <p className="text-note">Tệp này không có chữ nào.</p>
      ) : (
        <View text={content.text} fileName={fileName} />
      )}
      {content.isCut && (
        <p className="text-note">
          Tệp dài nên trình xem chỉ hiện phần đầu. Tải xuống để đọc hết.
        </p>
      )}
    </div>
  );
}

/**
 * Khung xem tài liệu: đổi trang, thu phóng, toàn màn hình. `file` là null khi
 * không có tệp để mở. Nơi dùng đặt `key` theo tài liệu.
 */
export function DocumentViewer({
  document: shown,
  file,
}: {
  document: DownloadableDocument;
  file: DocumentFile | null;
}) {
  const { format } = shown;
  const viewerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  /** Lấy từ tệp, null khi chưa mở xong hoặc định dạng không chia trang. */
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [zoom, setZoom] = useState(100);
  const { state, fail, retry } = useFileBytes(file, format);
  const { isFilling, isFullscreen, toggle } = useFullscreen(viewerRef);
  const isPaged = format === "pdf" && state.status !== "problem";
  const lastPage = pageCount ?? 1;

  const goTo = (target: number) => {
    if (target < 1 || target > lastPage || target === page) return;
    setPage(target);
    stageRef.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
  };

  const handleKeyDown = (
    event: Pick<
      KeyboardEvent,
      "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "key" | "preventDefault"
    > & { target: EventTarget | null },
  ) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    if (event.key === "Escape" && isFilling) {
      toggle();
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step === undefined || !isPaged || isTyping(event.target)) return;
    // Trang đang phóng to thì mũi tên dùng để cuộn ngang trong khung.
    const stage = stageRef.current;
    if (stage !== null && event.target === stage && canScrollSideways(stage)) {
      return;
    }
    event.preventDefault();
    goTo(page + step);
  };

  // Vừa mở trang, chưa chọn gì thì mũi tên vẫn sang trang được.
  const handlePageKeyDown = useEffectEvent(
    (event: globalThis.KeyboardEvent) => {
      if (event.target === document.body) handleKeyDown(event);
    },
  );
  useEffect(() => {
    const listener = (event: globalThis.KeyboardEvent) =>
      handlePageKeyDown(event);
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  // Chụm tay cho mức lẻ, bấm nút thì về mức chẵn gần nhất.
  const zoomOut = () =>
    setZoom(Math.max(MIN_ZOOM, (Math.ceil(zoom / ZOOM_STEP) - 1) * ZOOM_STEP));
  const zoomIn = () =>
    setZoom(Math.min(MAX_ZOOM, (Math.floor(zoom / ZOOM_STEP) + 1) * ZOOM_STEP));

  const renderContent = () => {
    if (state.status === "loading") {
      return <ViewerLoading label="Đang tải tệp" progress={state.progress} />;
    }
    if (state.status === "problem") {
      return (
        <ViewerProblem
          problem={state.problem}
          document={shown}
          onRetry={retry}
        />
      );
    }
    return (
      <Suspense
        fallback={<ViewerLoading label="Đang mở tệp" progress={null} />}
      >
        {format === "pdf" ? (
          <PdfView
            bytes={state.bytes}
            page={page}
            zoom={zoom}
            stageRef={stageRef}
            onOpen={setPageCount}
            onProblem={fail}
            onPage={goTo}
            onZoom={setZoom}
          />
        ) : (
          <TextContent
            bytes={state.bytes}
            document={shown}
            fileName={file?.fileName ?? ""}
            onRetry={retry}
          />
        )}
      </Suspense>
    );
  };

  return (
    <section
      ref={viewerRef}
      aria-label="Trình xem tài liệu"
      {...(isFilling && { role: "dialog", "aria-modal": true })}
      data-filling={isFilling || undefined}
      onKeyDown={handleKeyDown}
      className="viewer"
      style={{ "--zoom": zoom / 100 } as CSSProperties}
    >
      <div className="viewer-bar">
        {!isPaged ? (
          <span className="viewer-format">{documentFormatLabels[format]}</span>
        ) : (
          <div
            role="group"
            aria-label="Chuyển trang"
            className="viewer-group viewer-pages"
          >
            <IconButton
              variant="ghost"
              label="Trang trước"
              icon={<Icon icon="chevronLeft" size="md" />}
              isDisabled={page === 1}
              onClick={() => goTo(page - 1)}
              className="size-11.5"
            />
            {pageCount === null ? (
              <span className="viewer-value">Trang 1</span>
            ) : (
              <PageField page={page} pageCount={pageCount} onGo={goTo} />
            )}
            <IconButton
              variant="ghost"
              label="Trang sau"
              icon={<Icon icon="chevronRight" size="md" />}
              isDisabled={page === lastPage}
              onClick={() => goTo(page + 1)}
              className="size-11.5"
            />
          </div>
        )}
        <div role="group" aria-label="Thu phóng" className="viewer-group">
          <IconButton
            variant="ghost"
            label="Thu nhỏ"
            icon={<Icon icon={MinusIcon} size="md" />}
            isDisabled={zoom <= MIN_ZOOM}
            onClick={zoomOut}
            className="size-11.5"
          />
          <span aria-live="polite" className="viewer-value viewer-zoom">
            {zoom}%
          </span>
          <IconButton
            variant="ghost"
            label="Phóng to"
            icon={<Icon icon={PlusIcon} size="md" />}
            isDisabled={zoom >= MAX_ZOOM}
            onClick={zoomIn}
            className="size-11.5"
          />
        </div>
        <Button
          label={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
          onClick={toggle}
          className="min-h-11.5 px-5"
        />
      </div>
      <VisuallyHidden>
        <span role="status">
          {pageCount !== null && `Trang ${page} trên ${pageCount}`}
        </span>
      </VisuallyHidden>
      <div
        ref={stageRef}
        role="group"
        aria-label={
          isPaged
            ? "Nội dung tài liệu, dùng phím mũi tên trái và phải để chuyển trang"
            : "Nội dung tài liệu"
        }
        tabIndex={0}
        data-format={format}
        data-zoomed={zoom > 100 || undefined}
        className="viewer-stage"
      >
        {renderContent()}
      </div>
    </section>
  );
}
