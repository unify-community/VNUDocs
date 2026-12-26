"use client";

import { useId } from "react";
import Form from "next/form";
import { Button } from "@astryxdesign/core/Button";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { Glass } from "@/components/glass/glass";

/** Ô tìm kiếm lớn, gửi sang /search?q=. Vẫn chạy khi chưa tải xong JavaScript. */
export function SearchForm() {
  const inputId = useId();
  return (
    <Form
      action="/search"
      role="search"
      className="w-full max-w-160"
      onSubmit={(event) => {
        const query = new FormData(event.currentTarget).get("q");
        if (String(query).trim() === "") event.preventDefault();
      }}
    >
      <Glass variant="frost" isDense className="search-pill">
        <VisuallyHidden>
          <label htmlFor={inputId}>Tìm môn học hoặc tài liệu</label>
        </VisuallyHidden>
        <input
          id={inputId}
          type="search"
          name="q"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Thử gõ CTDL hoặc GT1"
        />
        <Button
          type="submit"
          variant="search"
          size="lg"
          label="Tìm"
          className="h-13.5 shrink-0 px-7.5 text-lg max-[24.3rem]:px-4 max-[24.3rem]:text-base"
        />
      </Glass>
    </Form>
  );
}
