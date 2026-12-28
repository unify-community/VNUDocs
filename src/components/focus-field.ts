import { flushSync } from "react-dom";

/**
 * Đưa focus tới ô lỗi đầu tiên. `showErrors` phải chạy xong trước, để lỗi được
 * đọc cùng tên ô.
 */
export function focusField(
  form: HTMLElement | null,
  name: string,
  showErrors: () => void,
) {
  flushSync(showErrors);
  form
    ?.querySelector<HTMLElement>(
      `[data-field="${name}"] :is(input:not([hidden]), textarea, button)`,
    )
    ?.focus();
}
