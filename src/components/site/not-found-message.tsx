import { Button } from "@astryxdesign/core/Button";
import { MessagePage } from "./message-page";
import { SearchForm } from "./search-form";

export function NotFoundMessage() {
  return (
    <MessagePage
      title="Không tìm thấy trang"
      description="Cuốn này không có trên kệ. Thử tìm bằng mã môn hoặc tên tài liệu."
    >
      <SearchForm />
      <Button label="Về trang chủ" size="lg" href="/" />
    </MessagePage>
  );
}
