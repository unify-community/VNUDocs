/**
 * Ref callback cho khung kệ sách: gắn data-more khi cuốn cuối còn nằm ngoài
 * khung, để home.css làm mờ mép phải báo còn sách phía sau.
 */
export function attachShelf(frame: HTMLElement | null) {
  const scroller = frame?.querySelector(".shelf-scroll");
  const lastBook = frame?.querySelector(".shelf-books li:last-child");
  if (!frame || !scroller || !lastBook) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      frame.toggleAttribute("data-more", entry.intersectionRatio < 0.9);
    },
    { root: scroller, threshold: 0.9 },
  );
  observer.observe(lastBook);
  return () => observer.disconnect();
}
