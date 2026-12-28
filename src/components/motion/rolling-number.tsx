"use client";

import { useState } from "react";

/** Số đổi thì số cũ trượt đi, số mới trượt vào: tăng đi lên, giảm đi xuống. */
export function RollingNumber({ value }: { value: number }) {
  const [shown, setShown] = useState<{ now: number; before?: number }>({
    now: value,
  });
  if (shown.now !== value) setShown({ now: value, before: shown.now });
  const { now, before } = shown;
  if (before === undefined) return <span className="rolling">{now}</span>;
  return (
    <span className="rolling" data-way={now > before ? "up" : "down"}>
      <span key={`cu-${before}-${now}`} aria-hidden className="rolling-old">
        {before}
      </span>
      <span key={`moi-${now}`} className="rolling-new">
        {now}
      </span>
    </span>
  );
}
