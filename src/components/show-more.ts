import { useRef, useState } from "react";
import { flushSync } from "react-dom";

/**
 * Danh sách dài hiện dần theo nút "Xem thêm". `resetKey` đổi (bộ lọc, kỳ) thì
 * quay về số ban đầu. Gắn `listRef` vào thẻ danh sách để chuyển focus tới mục
 * mới đầu tiên: tiêu đề nhận focus hay liên kết đầu tiên trong mục, không có thì
 * chính mục đó.
 */
export function useShowMore(initial: number, step: number, resetKey: string) {
  const listRef = useRef<HTMLUListElement & HTMLOListElement>(null);
  const [state, setState] = useState({ limit: initial, resetKey });
  const limit = state.resetKey === resetKey ? state.limit : initial;

  const showMore = () => {
    flushSync(() => setState({ limit: limit + step, resetKey }));
    const item = listRef.current?.children[limit];
    const target = item?.querySelector("h2[tabindex], a") ?? item;
    if (target instanceof HTMLElement) target.focus();
  };

  return { limit, listRef, showMore };
}
