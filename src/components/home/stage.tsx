"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CatPeek } from "@/components/illustrations/cats";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import { Laptop } from "@/components/illustrations/laptop";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";
import { tiltCard } from "@/components/motion/play-props";

const typeCards: { type: DocumentType; description: string; depth: number }[] =
  [
    { type: "exam", description: "Đề đã được phép chia sẻ", depth: 14 },
    { type: "note", description: "Bài tóm tắt sinh viên tự viết", depth: 24 },
    { type: "slide", description: "Slide được phép chia sẻ", depth: 18 },
    { type: "lab", description: "Code mẫu và bài thực hành", depth: 28 },
  ];

/** Các trang sách xòe ra sau laptop, cùng dáng với hai trang của logo. */
const fanPages = ["sky", "iris", "violet", "coral", "blush", "butter"];

const FIRST_TYPE: DocumentType = "note";
/** Thứ tự laptop tự đổi trang, kết thúc ở trang ban đầu rồi dừng hẳn. */
const tour: DocumentType[] = ["slide", "lab", "exam", FIRST_TYPE];
const TOUR_STEP_MS = 3200;

/**
 * Lần lượt mở từng trang, chỉ khi laptop đang trên màn hình. Chạm vào phần mở
 * đầu là dừng hẳn.
 */
function startTour(stage: HTMLElement, open: (type: DocumentType) => void) {
  let step = 0;
  let timer: number | undefined;
  const pause = () => window.clearInterval(timer);
  const advance = () => {
    open(tour[step]);
    step += 1;
    if (step === tour.length) stop();
  };
  const observer = new IntersectionObserver(([{ isIntersecting }]) => {
    pause();
    if (isIntersecting) timer = window.setInterval(advance, TOUR_STEP_MS);
  });
  const hero = stage.closest(".hero");
  const handlePointerDown = (event: Event) => {
    if ((event as PointerEvent).pointerType !== "mouse") stop();
  };
  const stop = () => {
    pause();
    observer.disconnect();
    hero?.removeEventListener("pointerdown", handlePointerDown);
  };

  hero?.addEventListener("pointerdown", handlePointerDown, { passive: true });
  observer.observe(stage.querySelector(".laptop") ?? stage);
  return stop;
}

export function Stage() {
  const [active, setActive] = useState<DocumentType>(FIRST_TYPE);
  /** Chỉ thẻ vừa được mở mới bay một tờ giấy vào laptop, lúc vào trang thì không. */
  const [sent, setSent] = useState<DocumentType>();
  const show = (type: DocumentType) => {
    setActive(type);
    setSent(type);
  };
  const stageRef = useRef<HTMLDivElement>(null);
  const stopTour = useRef<() => void>(undefined);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (stageRef.current === null) return;
    const stop = startTour(stageRef.current, (type) => {
      setActive(type);
      setSent(type);
    });
    stopTour.current = stop;
    return stop;
  }, []);

  const open = (type: DocumentType) => {
    stopTour.current?.();
    if (type !== active) show(type);
  };

  return (
    <div ref={stageRef} className="stage">
      <span aria-hidden className="stage-glow" />
      <span aria-hidden data-depth={10} className="stage-fan">
        {fanPages.map((tone) => (
          <span key={tone} className={`fan-page fan-${tone}`} />
        ))}
      </span>
      <CatPeek className="stage-cat" />
      <Laptop active={active} />
      {typeCards.map(({ type, description, depth }) => (
        <Link
          key={type}
          href={`/search?type=${type}`}
          data-depth={depth}
          onPointerEnter={(event) => {
            // Ngón tay lướt qua để cuộn trang không phải là rê chuột.
            if (event.pointerType !== "touch") open(type);
          }}
          onFocus={() => open(type)}
          {...tiltCard}
          className={`type-card type-card-${type}`}
        >
          <span className="type-card-face">
            <DocumentIllustration name={type} />
            <span className="type-card-title">{documentTypeLabels[type]}</span>
            <span className="type-card-text">{description}</span>
          </span>
          {sent === type && <span aria-hidden className="type-card-sheet" />}
        </Link>
      ))}
    </div>
  );
}
