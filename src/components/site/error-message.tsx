import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { MessagePage } from "./message-page";

export function ErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <MessagePage
      title="Trang gặp lỗi"
      description="Nội dung chưa tải được. Hãy thử lại, hoặc quay về trang chủ."
    >
      <HStack gap={2} wrap="wrap">
        <Button variant="primary" size="lg" label="Thử lại" onClick={onRetry} />
        <Button size="lg" label="Về trang chủ" href="/" />
      </HStack>
    </MessagePage>
  );
}
