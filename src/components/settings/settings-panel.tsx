"use client";

import { useState, type ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import {
  RequireAccount,
  type AccountPageProps,
} from "@/components/account/require-account";
import { LoadingCopy } from "@/components/loading-copy";
import { schoolNames } from "@/lib/labels";
import { useErrorToast } from "@/components/use-error-toast";
import { useAccountActions } from "@/lib/session/account-actions";
import type { User } from "@/lib/types";
import { AvatarEditor } from "./avatar-editor";
import { ConsentSection } from "./consent-section";
import { DeleteAccount } from "./delete-account";
import { ExportData } from "./export-data";
import { ProfileForm } from "./profile-form";

const sections = {
  profile: {
    title: "Hồ sơ",
    description: "Bạn có thể chọn hiển thị danh tính bên dưới.",
  },
  leaderboard: {
    title: "Quyền riêng tư",
    description:
      "Áp dụng cho cả tài liệu cũ và mới. Quản trị viên vẫn biết người đăng.",
  },
  consents: {
    title: "Những gì bạn đã đồng ý",
    description: "Các văn bản và ngày bạn đã đồng ý.",
  },
  data: {
    title: "Dữ liệu của tôi",
    description: "Tải xuống một tệp JSON, mở được bằng mọi phần mềm đọc chữ.",
  },
  deletion: {
    title: "Xóa tài khoản",
    description: "Không khôi phục lại được.",
  },
};

function SettingsRow({
  name,
  children,
}: {
  name: keyof typeof sections;
  children?: ReactNode;
}) {
  const { title, description } = sections[name];
  const id = `settings-${name}`;
  return (
    <section aria-labelledby={id} className="settings-row">
      <div>
        <Heading level={2} id={id} className="settings-title">
          {title}
        </Heading>
        <Text as="p" display="block" color="secondary" className="mt-1.5">
          {description}
        </Text>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function SettingsPanelFallback() {
  return (
    <LoadingCopy>
      <div className="settings">
        {(Object.keys(sections) as (keyof typeof sections)[]).map((name) => (
          <SettingsRow key={name} name={name} />
        ))}
      </div>
    </LoadingCopy>
  );
}

/** Phải nằm trong Suspense. */
export function SettingsPanel({ isSample }: { isSample: boolean }) {
  return (
    <RequireAccount fallback={<SettingsPanelFallback />}>
      {(props) => (
        <SettingsContent key={props.user.id} isSample={isSample} {...props} />
      )}
    </RequireAccount>
  );
}

function SettingsContent({
  user,
  session,
  isSample,
}: AccountPageProps & { isSample: boolean }) {
  const isLocked = session.status === "locked";
  return (
    <div className="settings">
      <SettingsRow name="profile">
        <AvatarEditor user={user} isLocked={isLocked} />
        {isLocked ? <LockedProfile user={user} /> : <ProfileForm user={user} />}
      </SettingsRow>
      <SettingsRow name="leaderboard">
        {session.hasWithdrawnConsent ? (
          <Text as="p">
            Danh tính của bạn đang được ẩn. Hãy đồng ý lại trước khi bật hiển
            thị công khai.
          </Text>
        ) : (
          <LeaderboardSwitch user={user} isLocked={isLocked} />
        )}
      </SettingsRow>
      <SettingsRow name="consents">
        <ConsentSection user={user} session={session} />
      </SettingsRow>
      <SettingsRow name="data">
        <Text as="p" display="block" className="mb-3.5">
          Có hồ sơ, tài liệu đã góp, vote, tài liệu đã lưu, báo cáo, yêu cầu tài
          liệu và những lần đồng ý{isSample && ", kèm hồ sơ gỡ bỏ"}. Tệp của tài
          liệu không nằm trong đó.
        </Text>
        <ExportData user={user} session={session} />
      </SettingsRow>
      <SettingsRow name="deletion">
        <Text as="p" display="block" className="mb-3.5">
          Bạn chọn xóa hẳn tài liệu đã góp, hoặc giữ lại và bỏ tên bạn khỏi đó.
        </Text>
        <DeleteAccount user={user} />
      </SettingsRow>
    </div>
  );
}

function LockedProfile({ user }: { user: User }) {
  const facts = [
    ["Nickname", user.nickname],
    ["Trường", schoolNames[user.school]],
    ["Khóa", user.cohort],
    ["Khoa", user.faculty],
  ];
  return (
    <>
      <Text as="p" display="block" className="settings-note mb-3">
        Tài khoản đang bị khóa nên chưa sửa được hồ sơ.
      </Text>
      <dl className="fact-list">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function LeaderboardSwitch({
  user,
  isLocked,
}: {
  user: User;
  isLocked: boolean;
}) {
  const { showOnLeaderboard } = user;
  const { saveProfile } = useAccountActions(user);
  const showError = useErrorToast();
  /** Giá trị vừa bấm, null khi không chờ máy chủ. */
  const [pending, setPending] = useState<boolean | null>(null);
  const isShown = pending ?? showOnLeaderboard;

  const change = async (value: boolean) => {
    if (pending !== null) return;
    setPending(value);
    try {
      await saveProfile({ showOnLeaderboard: value });
    } catch (error) {
      showError(error);
    } finally {
      setPending(null);
    }
  };

  return (
    <Switch
      label="Hiển thị danh tính công khai"
      description={
        isShown
          ? "Nickname, ảnh và trường hiện trên mọi tài liệu bạn đã đăng và trên bảng xếp hạng cùng điểm của bạn."
          : "Bạn đăng ẩn danh và không xuất hiện trên bảng xếp hạng. Điểm vẫn được tích lũy."
      }
      labelPosition="start"
      labelSpacing="spread"
      value={isShown}
      isDisabled={isLocked && !isShown}
      disabledMessage="Tài khoản bị khóa nên chưa bật lại được."
      onChange={(checked) => void change(checked)}
    />
  );
}
