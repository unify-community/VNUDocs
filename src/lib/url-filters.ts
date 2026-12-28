/** Phần chung của URLSearchParams ở server, client và bản chỉ đọc của Next. */
export interface SearchParamsReader {
  get(name: string): string | null;
}

/** searchParams của một trang ở server. Tên lặp lại thì lấy giá trị đầu. */
export function toParamsReader(
  values: Record<string, string | string[] | undefined>,
): SearchParamsReader {
  return {
    get: (name) => {
      const value = values[name];
      return (Array.isArray(value) ? value[0] : value) ?? null;
    },
  };
}

/** Bỏ các giá trị trống. Trả về "" hoặc chuỗi bắt đầu bằng "?". */
export function buildSearch(
  values: Record<string, string | null | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value) params.set(name, value);
  }
  const search = params.toString();
  return search === "" ? "" : `?${search}`;
}

/**
 * Đổi bộ lọc trên URL mà không tải lại dữ liệu; useSearchParams tự cập nhật.
 * "push" để nút Back quay lại lựa chọn trước, "replace" khi đang gõ dở.
 */
export function writeSearch(search: string, mode: "push" | "replace"): void {
  if (search === window.location.search) return;
  const url = `${window.location.pathname}${search}`;
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}
