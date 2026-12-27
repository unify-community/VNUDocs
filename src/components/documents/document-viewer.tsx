"use client";

import {
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { documentFormatLabels } from "@/lib/labels";
import { SamplePage, type ViewerPageProps } from "./sample-page";
import { MinusIcon, PlusIcon } from "./viewer-icons";

const MIN_ZOOM = 50;
const MAX_ZOOM = 200;
const ZOOM_STEP = 25;

function subscribeFullscreen(listener: () => void) {
  document.addEventListener("fullscreenchange", listener);
  return () => document.removeEventListener("fullscreenchange", listener);
}

const canScrollSideways = (element: HTMLElement) =>
  element.scrollWidth > element.clientWidth;

/** Khung xem: đổi trang, thu phóng và toàn màn hình, không phụ thuộc định dạng. */
export function DocumentViewer({
  document: file,
  pageCount,
}: Pick<ViewerPageProps, "document"> & {
  /** null với định dạng không chia trang. */
  pageCount: number | null;
}) {
  const viewerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);
  // iPhone không cho một phần tử chiếm toàn màn hình, nên ẩn nút ở đó.
  const canFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenEnabled,
    () => false,
  );
  const isFullscreen = useSyncExternalStore(
    subscribeFullscreen,
    () => document.fullscreenElement !== null,
    () => false,
  );

  const goTo = (target: number) => {
    if (pageCount === null || target < 1 || target > pageCount) return;
    setPage(target);
    stageRef.current?.scrollTo({ top: 0, left: 0 });
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (step === undefined || pageCount === null) return;
    // Trang đang phóng to thì mũi tên dùng để cuộn ngang trong khung.
    const stage = stageRef.current;
    if (stage !== null && event.target === stage && canScrollSideways(stage)) {
      return;
    }
    event.preventDefault();
    goTo(page + step);
  };

  const toggleFullscreen = () => {
    const change = isFullscreen
      ? document.exitFullscreen()
      : viewerRef.current?.requestFullscreen();
    // Trình duyệt từ chối thì trang vẫn dùng được như cũ.
    change?.catch(() => undefined);
  };

  return (
    <section
      ref={viewerRef}
      aria-label="Trình xem tài liệu"
      onKeyDown={handleKeyDown}
      className="viewer"
    >
      <div className="viewer-bar">
        {pageCount === null ? (
          <span className="viewer-format">
            {documentFormatLabels[file.format]}
          </span>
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
            <span aria-live="polite" className="viewer-value">
              Trang {page} / {pageCount}
            </span>
            <IconButton
              variant="ghost"
              label="Trang sau"
              icon={<Icon icon="chevronRight" size="md" />}
              isDisabled={page === pageCount}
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
            isDisabled={zoom === MIN_ZOOM}
            onClick={() => setZoom(zoom - ZOOM_STEP)}
            className="size-11.5"
          />
          <span aria-live="polite" className="viewer-value viewer-zoom">
            {zoom}%
          </span>
          <IconButton
            variant="ghost"
            label="Phóng to"
            icon={<Icon icon={PlusIcon} size="md" />}
            isDisabled={zoom === MAX_ZOOM}
            onClick={() => setZoom(zoom + ZOOM_STEP)}
            className="size-11.5"
          />
        </div>
        {canFullscreen && (
          <Button
            label={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
            onClick={toggleFullscreen}
            className="min-h-11.5 px-5"
          />
        )}
      </div>
      <div
        ref={stageRef}
        role="group"
        aria-label={
          pageCount === null
            ? "Nội dung tài liệu"
            : "Nội dung tài liệu, dùng phím mũi tên trái và phải để chuyển trang"
        }
        tabIndex={0}
        className="viewer-stage"
      >
        <div
          className="viewer-paper"
          style={{ "--zoom": zoom / 100 } as CSSProperties}
        >
          <SamplePage document={file} page={page} />
        </div>
      </div>
    </section>
  );
}
