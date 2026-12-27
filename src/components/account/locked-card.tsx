import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { formatDate, stripSamplePrefix } from "@/lib/format";
import { lockLevelLabels } from "@/lib/labels";
import { CONTACT_EMAIL } from "@/lib/legal";
import type { AccountLock } from "@/lib/types";

function getAppealHref(nickname: string, lock: AccountLock) {
  const subject = `Khiếu nại khóa tài khoản ${nickname}`;
  const body = [
    `Nickname: ${nickname}`,
    `Mức khóa: ${lockLevelLabels[lock.level]}`,
    "Vì sao tôi nghĩ có nhầm lẫn: ",
  ].join("\r\n");
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

interface LockedCardProps {
  nickname: string;
  lock: AccountLock;
  isSample: boolean;
  onSignOut: () => void;
}

/** Mức khóa, lý do và cách khiếu nại, theo mục 3.3 của Điều khoản sử dụng. */
export function LockedCard({
  nickname,
  lock,
  isSample,
  onSignOut,
}: LockedCardProps) {
  // Khóa tạm mà thiếu ngày mở thì vẫn đang khóa không thời hạn.
  const unlockAt = lock.level === "permanent" ? null : lock.unlockAt;
  const facts = [
    ["Mức khóa", lockLevelLabels[lock.level]],
    ["Lý do", stripSamplePrefix(lock.reason)],
    [
      unlockAt === null ? "Không dùng được" : "Tạm ngừng",
      "Tải lên, vote, lưu, yêu cầu, báo cáo",
    ],
  ];

  return (
    <div className="account-card locked-card">
      <Heading level={1} type="display-3" className="locked-title">
        {lock.level === "permanent"
          ? "Tài khoản đã bị khóa vĩnh viễn"
          : "Tài khoản đang bị khóa tạm thời"}
      </Heading>
      <Text as="p" display="block" type="large" className="mt-2.5 mb-5">
        {unlockAt === null ? (
          "Tài khoản này không có ngày mở lại. Bạn vẫn tìm, xem và tải tài liệu được."
        ) : (
          <>
            Mở lại ngày <strong>{formatDate(unlockAt)}</strong>. Trong lúc này
            bạn vẫn tìm, xem và tải tài liệu được.
          </>
        )}
      </Text>
      <dl className="fact-list">
        {facts.map(([term, detail]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <div className="locked-appeal mt-5">
        <Heading level={2} className="text-base">
          Bạn nghĩ có nhầm lẫn?
        </Heading>
        <Text as="p" display="block">
          Gửi khiếu nại trong 15 ngày kể từ khi nhận thông báo. Ban quản trị trả
          lời trong 5 ngày làm việc.
        </Text>
      </div>
      <HStack gap={2} wrap="wrap" className="locked-actions mt-6">
        <Button
          variant="primary"
          size="lg"
          label="Gửi khiếu nại qua email"
          href={getAppealHref(nickname, lock)}
          className="px-5"
        />
        <Button
          size="lg"
          label="Dữ liệu cá nhân của tôi"
          href="/settings"
          className="px-5"
        />
        <Button
          variant="ghost"
          size="lg"
          label="Đăng xuất"
          onClick={onSignOut}
        />
      </HStack>
      {isSample && (
        <Text as="p" display="block" color="secondary" className="mt-4">
          Dữ liệu mẫu
        </Text>
      )}
    </div>
  );
}
