/** Đưa thẻ đang mở vào giữa thanh thẻ cuộn ngang, không cuộn cả trang. */
export function attachCurrentTab(list: HTMLElement | null) {
  const current = list?.querySelector<HTMLElement>('[aria-current="page"]');
  if (!list || !current) return;
  const listBox = list.getBoundingClientRect();
  const box = current.getBoundingClientRect();
  list.scrollLeft +=
    box.left + box.width / 2 - (listBox.left + listBox.width / 2);
}
