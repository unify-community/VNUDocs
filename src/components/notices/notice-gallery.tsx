"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import type { NoticeMedia } from "@/lib/notices";

/** Một ảnh, một video, hoặc nhiều ảnh vuốt ngang được. */
export function NoticeGallery({ items }: { items: NoticeMedia[] }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [scrolled, setScrolled] = useState(0);
  // Bản xem trước bớt ảnh thì vị trí cũ có thể đã ở ngoài.
  const active = Math.min(scrolled, items.length - 1);
  const [first] = items;
  if (first === undefined) return null;
  if (first.kind === "video")
    return (
      <div className="notice-cover notice-video">
        <video
          key={first.url}
          src={first.url}
          aria-label={first.alt || "Video của thông báo"}
          controls
          playsInline
          preload="metadata"
        />
      </div>
    );
  const show = (index: number) => {
    const track = trackRef.current;
    track?.scrollTo({ left: index * track.clientWidth });
  };
  const hasMany = items.length > 1;
  return (
    <div className="notice-cover">
      <ul
        ref={trackRef}
        tabIndex={hasMany ? 0 : undefined}
        aria-label={hasMany ? `${items.length} ảnh, vuốt để xem` : undefined}
        onScroll={({ currentTarget: track }) =>
          setScrolled(Math.round(track.scrollLeft / track.clientWidth))
        }
        className="notice-track"
      >
        {items.map(({ id, url, alt }) => (
          <li key={id}>
            <Image unoptimized src={url} alt={alt} width={1600} height={800} />
          </li>
        ))}
      </ul>
      {hasMany && (
        <div className="notice-controls">
          <IconButton
            label="Ảnh trước"
            icon={<Icon icon="chevronLeft" />}
            isDisabled={active === 0}
            onClick={() => show(active - 1)}
          />
          <span aria-live="polite">
            {active + 1}/{items.length}
          </span>
          <IconButton
            label="Ảnh sau"
            icon={<Icon icon="chevronRight" />}
            isDisabled={active === items.length - 1}
            onClick={() => show(active + 1)}
          />
        </div>
      )}
    </div>
  );
}
