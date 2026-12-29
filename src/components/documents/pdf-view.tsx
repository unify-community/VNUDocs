"use client";

import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
// Bản legacy chạy được trên Safari và Chrome cũ hơn vài phiên bản.
import {
  getDocument,
  GlobalWorkerOptions,
  PasswordException,
  VerbosityLevel,
} from "pdfjs-dist/legacy/build/pdf.mjs";
import { toParagraphs, type PdfTextItem } from "@/lib/pdf-text";
import { PageDrawer } from "./draw-pdf-page";
import type { FileProblem } from "./read-document-file";
import { usePageGestures } from "./use-page-gestures";
import { ViewerLoading } from "./viewer-parts";

GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

/** Phần giải mã ảnh quét và font chuẩn, chép từ gói pdfjs-dist. */
const assets = {
  wasmUrl: "/pdfjs/wasm/",
  iccUrl: "/pdfjs/iccs/",
  standardFontDataUrl: "/pdfjs/standard_fonts/",
};

const RESIZE_DELAY_MS = 120;

interface PdfViewProps {
  bytes: Uint8Array<ArrayBuffer>;
  page: number;
  zoom: number;
  stageRef: RefObject<HTMLDivElement | null>;
  onOpen: (pageCount: number) => void;
  onProblem: (problem: FileProblem) => void;
  onPage: (page: number) => void;
  onZoom: (zoom: number) => void;
}

interface OpenedPdf {
  bytes: PdfViewProps["bytes"];
  isActive: () => boolean;
  pdf: PDFDocumentProxy;
  drawer: PageDrawer;
}

function usePdf(
  bytes: Uint8Array<ArrayBuffer>,
  onOpen: PdfViewProps["onOpen"],
  onProblem: PdfViewProps["onProblem"],
) {
  const [opened, setOpened] = useState<OpenedPdf | null>(null);
  const handleOpen = useEffectEvent((next: OpenedPdf) => {
    setOpened(next);
    onOpen(next.pdf.numPages);
  });
  const handleError = useEffectEvent((error: unknown) =>
    onProblem(error instanceof PasswordException ? "password" : "broken"),
  );
  useEffect(() => {
    let isActive = true;
    let drawer: PageDrawer | null = null;
    const task = getDocument({
      // PDF.js lấy luôn vùng nhớ được đưa, nên phải đưa bản sao.
      data: bytes.slice(),
      verbosity: VerbosityLevel.ERRORS,
      ...assets,
    });
    task.promise.then(
      (pdf) => {
        if (!isActive) return;
        drawer = new PageDrawer(pdf);
        handleOpen({ pdf, drawer, bytes, isActive: () => isActive });
      },
      (error: unknown) => {
        if (isActive) handleError(error);
      },
    );
    return () => {
      isActive = false;
      drawer?.clear();
      void task.destroy();
    };
  }, [bytes]);
  return opened?.bytes === bytes ? opened : null;
}

/** Bề ngang thật của trang giấy, chờ cỡ cửa sổ đứng yên rồi mới báo. */
function useWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const measure = () => setWidth(Math.round(element.clientWidth));
    const observer = new ResizeObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(measure, RESIZE_DELAY_MS);
    });
    measure();
    observer.observe(element);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [ref]);
  return width;
}

/** Chữ của trang đang xem. Mảng rỗng khi trang chỉ có ảnh. */
function usePageText(opened: OpenedPdf | null, page: number) {
  const [text, setText] = useState<{ page: number; lines: string[] }>();
  useEffect(() => {
    if (!opened?.isActive()) return;
    let isActive = true;
    opened.pdf
      .getPage(page)
      .then((proxy) =>
        isActive && opened.isActive() ? proxy.getTextContent() : null,
      )
      .then(
        (content) => {
          if (!content || !isActive || !opened.isActive()) return;
          const { items } = content;
          const parts = items.filter(
            (item): item is typeof item & PdfTextItem => "str" in item,
          );
          setText({ page, lines: toParagraphs(parts) });
        },
        () => {
          if (isActive) setText({ page, lines: [] });
        },
      );
    return () => {
      isActive = false;
    };
  }, [opened, page]);
  return text?.page === page ? text.lines : null;
}

export default function PdfView({
  bytes,
  page,
  zoom,
  stageRef,
  onOpen,
  onProblem,
  onPage,
  onZoom,
}: PdfViewProps) {
  const paperRef = useRef<HTMLDivElement>(null);
  const holderRef = useRef<HTMLDivElement>(null);
  const opened = usePdf(bytes, onOpen, onProblem);
  const pdf = opened?.pdf ?? null;
  const width = useWidth(paperRef);
  const lines = usePageText(opened, page);
  usePageGestures({
    stageRef,
    paperRef,
    page,
    pageCount: pdf?.numPages ?? 1,
    zoom,
    onPage,
    onZoom,
  });

  const handleDrawError = useEffectEvent((error: unknown) => {
    console.error(error);
    onProblem("broken");
  });
  useEffect(() => {
    const holder = holderRef.current;
    if (!opened?.isActive() || holder === null || width === 0) return;
    return opened.drawer.show(holder, page, width, (error) =>
      handleDrawError(error),
    );
  }, [opened, page, width]);

  return (
    <>
      {pdf === null && <ViewerLoading label="Đang mở tệp" progress={null} />}
      <div
        ref={paperRef}
        className="viewer-paper pdf-paper"
        data-waiting={pdf === null || undefined}
      >
        <div ref={holderRef} className="pdf-holder" />
        {/* Chữ trong suốt nằm trên hình, để trình đọc màn hình đọc được trang. */}
        <div className="pdf-text">
          {lines?.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
          {lines?.length === 0 && (
            <p>Trang này chỉ có hình, không có chữ để đọc.</p>
          )}
        </div>
      </div>
    </>
  );
}
