import type { Metadata } from "next";
import { NotFoundMessage } from "@/components/site/not-found-message";

export const metadata: Metadata = { title: "Không tìm thấy trang" };

/** Layout của nhóm này đã có khung trang, nên chỉ vẽ phần nội dung. */
export default function NotFound() {
  return <NotFoundMessage />;
}
