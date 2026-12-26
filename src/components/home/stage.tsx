"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import { Laptop } from "@/components/illustrations/laptop";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";

const typeCards: { type: DocumentType; description: string; depth: number }[] =
  [
    { type: "exam", description: "Đề đã được phép chia sẻ", depth: 14 },
    { type: "note", description: "Bài tóm tắt sinh viên tự viết", depth: 24 },
    { type: "slide", description: "Giảng viên cho phép đăng", depth: 18 },
    { type: "lab", description: "Code mẫu và bài thực hành", depth: 28 },
  ];

const FIRST_TYPE: DocumentType = "note";
/** Thứ tự laptop tự đổi trang, kết thúc ở trang ban đầu rồi dừng hẳn. */
const tour: DocumentType[] = ["slide", "lab", "exam", FIRST_TYPE];
const TOUR_STEP_MS = 3200;

/** Laptop và bốn thẻ. Rê chuột hay focus vào thẻ nào, laptop mở loại đó. */
export function Stage() {
  const [active, setActive] = useState<DocumentType>(FIRST_TYPE);
  const isTouched = useRef(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers = tour.map((type, index) =>
      setTimeout(
        () => {
          if (!isTouched.current) setActive(type);
        },
        TOUR_STEP_MS * (index + 1),
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  const open = (type: DocumentType) => {
    isTouched.current = true;
    setActive(type);
  };

  return (
    <div className="stage">
      <Laptop active={active} />
      {typeCards.map(({ type, description, depth }) => (
        <Link
          key={type}
          href={`/search?loai=${type}`}
          data-depth={depth}
          onPointerEnter={() => open(type)}
          onFocus={() => open(type)}
          className={`type-card type-card-${type}`}
        >
          <span className="type-card-face">
            <DocumentIllustration name={type} />
            <span className="type-card-title">{documentTypeLabels[type]}</span>
            <span className="type-card-text">{description}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
