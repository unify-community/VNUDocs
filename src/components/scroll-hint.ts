/**
 * Tạo ref callback cho khung cuộn ngang: gắn data-more khi phần tử cuối còn nằm
 * ngoài khung, để CSS làm mờ mép phải báo còn nội dung phía sau.
 */
export function createScrollHint(
  scrollerSelector: string,
  endSelector: string,
) {
  return (frame: HTMLElement | null) => {
    const scroller = frame?.querySelector(scrollerSelector);
    const end = frame?.querySelector(endSelector);
    if (!frame || !scroller || !end) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        frame.toggleAttribute("data-more", entry.intersectionRatio < 0.9);
      },
      { root: scroller, threshold: 0.9 },
    );
    observer.observe(end);
    return () => observer.disconnect();
  };
}
