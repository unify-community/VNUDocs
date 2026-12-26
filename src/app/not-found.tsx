import type { Metadata } from "next";
import { Button } from "@astryxdesign/core/Button";
import { MessagePage } from "@/components/site/message-page";
import { SearchForm } from "@/components/site/search-form";
import { SiteShell } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "Không tìm thấy trang | VNUDocs" };

export default function NotFound() {
  return (
    <SiteShell>
      <MessagePage
        title="Không tìm thấy trang"
        description="Đường dẫn này không có, hoặc tài liệu không còn hiển thị. Bạn có thể tìm lại bằng mã môn hoặc tên tài liệu."
      >
        <SearchForm />
        <Button label="Về trang chủ" size="lg" href="/" />
      </MessagePage>
    </SiteShell>
  );
}
