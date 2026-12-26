"use client";

import type { ReactNode } from "react";

let observer: IntersectionObserver | undefined;

function handleEntries(entries: IntersectionObserverEntry[]) {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    target.setAttribute("data-reveal", "shown");
    observer?.unobserve(target);
  }
}

/**
 * Chỉ giấu phần còn nằm dưới màn hình lúc trang chạy xong JavaScript, nên không
 * có JavaScript hay tải lại giữa trang thì nội dung vẫn hiện.
 */
function attachReveal(element: HTMLElement | null) {
  if (element === null) return;
  if (element.getBoundingClientRect().top < window.innerHeight) return;
  observer ??= new IntersectionObserver(handleEntries, {
    rootMargin: "0px 0px -12% 0px",
  });
  element.setAttribute("data-reveal", "hidden");
  observer.observe(element);
  return () => observer?.unobserve(element);
}

/** Hiện dần khi cuộn tới. Kiểu chuyển động nằm trong home.css. */
export function Reveal({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div ref={attachReveal} className={`reveal ${className}`}>
      {children}
    </div>
  );
}
