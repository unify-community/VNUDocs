"use client";

import { useEffect } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";

/** Trang lỗi của khu quản trị, giữ trơn như cả khu. */
export default function AdminError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="admin-card">
      <Heading level={1} className="admin-document-title">
        Trang gặp lỗi
      </Heading>
      <Text as="p" display="block">
        Dữ liệu chưa hiện được. Những việc đã làm trước đó vẫn được giữ.
      </Text>
      <HStack gap={2} wrap="wrap">
        <Button variant="primary" size="lg" label="Thử lại" onClick={retry} />
        <Button size="lg" label="Về tổng quan" href="/admin" />
      </HStack>
    </div>
  );
}
