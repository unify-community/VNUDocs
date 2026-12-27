"use client";

import { useEffect, useId, useRef } from "react";
import Form from "next/form";
import { Button } from "@astryxdesign/core/Button";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { Glass } from "@/components/glass/glass";
import { MAX_QUERY_LENGTH } from "@/lib/quick-search";

/** Ô tìm kiếm lớn, gửi sang /search?q=. Vẫn chạy khi chưa tải xong JavaScript. */
export function SearchForm({
  query,
}: {
  /** Từ khóa đang xem, chỉ có ở trang kết quả. Ô nhập khi đó thấp hơn. */
  query?: string;
}) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const isResultsPage = query !== undefined;

  // Ô nhập không bị điều khiển để bộ gõ tiếng Việt không mất dấu, nên phải ghi
  // lại khi từ khóa trên URL đổi vì nút Back hay tìm nhanh.
  useEffect(() => {
    if (inputRef.current && query !== undefined) inputRef.current.value = query;
  }, [query]);

  return (
    <Form
      action="/search"
      role="search"
      className="w-full max-w-160"
      onSubmit={(event) => {
        // Ở trang kết quả, xóa trắng rồi bấm Tìm là xem tất cả tài liệu.
        const value = new FormData(event.currentTarget).get("q");
        if (!isResultsPage && String(value).trim() === "") {
          event.preventDefault();
        }
      }}
    >
      <Glass variant="frost" isDense className="search-pill">
        <VisuallyHidden>
          <label htmlFor={inputId}>Tìm môn học hoặc tài liệu</label>
        </VisuallyHidden>
        <input
          ref={inputRef}
          id={inputId}
          type="search"
          name="q"
          enterKeyHint="search"
          autoComplete="off"
          maxLength={MAX_QUERY_LENGTH}
          defaultValue={query}
          placeholder="Thử gõ CTDL hoặc GT1"
        />
        <Button
          type="submit"
          variant="search"
          size="lg"
          label="Tìm"
          className={
            isResultsPage
              ? "h-12 shrink-0 px-5"
              : "h-13.5 shrink-0 px-7.5 text-lg max-[24.3rem]:px-4 max-[24.3rem]:text-base"
          }
        />
      </Glass>
    </Form>
  );
}
