import { useCallback } from "react";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { LoadError } from "@/components/load-error";
import { useLoaded } from "@/components/use-loaded";
import { getSanctions, type SanctionEntry } from "@/lib/admin-api";
import { formatDateTime, stripSamplePrefix } from "@/lib/format";
import { lockLevelLabels } from "@/lib/labels";
import type { User } from "@/lib/types";
import { useAdminData } from "./admin-context";

export function SanctionHistory({ user }: { user: User }) {
  const { isSample, now } = useAdminData();
  const history = useLoaded(
    useCallback(
      async (signal: AbortSignal): Promise<SanctionEntry[]> => {
        if (!isSample) return getSanctions(user.id, signal);
        return user.lock ? [{ ...user.lock, id: user.id, createdAt: now }] : [];
      },
      [user, isSample, now],
    ),
  );
  if (history.status === "loading") return <Spinner label="Đang tải lịch sử" />;
  if (history.status === "failed")
    return <LoadError error={history.error} onRetry={history.retry} />;
  if (!history.value.length) return <Text as="p">Chưa có lần xử lý nào.</Text>;
  return (
    <ol className="admin-rows long-list">
      {history.value.map((item) => (
        <li key={item.id} className="py-3">
          <VStack gap={1}>
            <Text weight="semibold">
              {item.level === "lifted"
                ? "Gỡ hạn chế"
                : lockLevelLabels[item.level]}
            </Text>
            <Text type="supporting">
              {isSample
                ? "Trạng thái hiện tại trong dữ liệu mẫu"
                : formatDateTime(item.createdAt)}
            </Text>
            <Text wordBreak="break-word">
              {stripSamplePrefix(item.reason) || "Không ghi lý do"}
            </Text>
            {item.unlockAt && (
              <Text type="supporting">
                Hạn khóa đến {formatDateTime(item.unlockAt)}
              </Text>
            )}
          </VStack>
        </li>
      ))}
    </ol>
  );
}
