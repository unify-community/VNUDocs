import { useEffect, useState } from "react";

export type Loaded<T> =
  | { status: "loading" }
  | { status: "failed"; error: unknown; retry: () => void }
  | { status: "ready"; value: T; reload: () => void };

/**
 * Đọc một lần từ API. `load` phải là cùng một hàm giữa các lần render, đổi hàm
 * là đọc lại. Gọi `reload` thì giá trị cũ vẫn hiện tới khi có giá trị mới.
 */
export function useLoaded<T>(
  load: (signal: AbortSignal) => Promise<T>,
): Loaded<T> {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<
    | ({ load: typeof load; attempt: number } & (
        { value: T; error?: undefined } | { value?: undefined; error: unknown }
      ))
    | null
  >(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    load(signal).then(
      (value) => {
        if (!signal.aborted) setResult({ load, attempt, value });
      },
      (error: unknown) => {
        if (!signal.aborted) setResult({ load, attempt, error });
      },
    );
    return () => controller.abort();
  }, [load, attempt]);

  const again = () => setAttempt(attempt + 1);
  if (result === null || result.load !== load) return { status: "loading" };
  if ("error" in result) {
    return result.attempt === attempt
      ? { status: "failed", error: result.error, retry: again }
      : { status: "loading" };
  }
  return { status: "ready", value: result.value as T, reload: again };
}
