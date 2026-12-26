"use client";

import { useState } from "react";
import Form from "next/form";
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { TextInput } from "@astryxdesign/core/TextInput";

/** Ô tìm kiếm lớn, gửi sang /search?q=. Vẫn chạy khi chưa tải xong JavaScript. */
export function SearchForm() {
  const [query, setQuery] = useState("");
  return (
    <Form
      action="/search"
      role="search"
      className="w-full max-w-2xl"
      onSubmit={(event) => {
        if (query.trim() === "") event.preventDefault();
      }}
    >
      <HStack gap={2} width="100%">
        <TextInput
          type="search"
          label="Tìm môn học hoặc tài liệu"
          isLabelHidden
          placeholder="Mã môn, tên môn hoặc tài liệu"
          startIcon="search"
          size="lg"
          htmlName="q"
          enterKeyHint="search"
          value={query}
          onChange={setQuery}
          hasClear
          width="100%"
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          label="Tìm kiếm"
          className="shrink-0"
        />
      </HStack>
    </Form>
  );
}
