"use client";

import { useSearchParams } from "next/navigation";
import { SearchForm } from "@/components/site/search-form";
import { parseQuery } from "@/lib/quick-search";

/** Ô tìm kiếm điền sẵn từ khóa. Đứng ngoài phần chờ dữ liệu để giữ focus. */
export function SearchField() {
  return <SearchForm query={parseQuery(useSearchParams().get("q"))} />;
}
