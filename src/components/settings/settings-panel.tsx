"use client";

import type { ReactNode } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Switch } from "@astryxdesign/core/Switch";
import { Text } from "@astryxdesign/core/Text";
import {
  RequireAccount,
  type AccountPageProps,
} from "@/components/account/require-account";
import { LoadingCopy } from "@/components/loading-copy";
import { schoolNames } from "@/lib/labels";
import { saveProfile } from "@/lib/session/account-setup";
import type { User } from "@/lib/types";
import { AvatarEditor } from "./avatar-editor";
import { ConsentSection } from "./consent-section";
import { DeleteAccount } from "./delete-account";
import { ExportData } from "./export-data";
import { ProfileForm } from "./profile-form";

const sections = {
  profile: {
    title: "Hồ sơ",
    description: "Mọi người thấy ảnh, nickname và trường của bạn.",
  },
  leaderboard: {
    title: "Bảng xếp hạng",
    description: "Tắt lúc nào cũng được, điểm của bạn vẫn giữ.",
  },
  consents: {
    title: "Những gì bạn đã đồng ý",
    description: "Rút đồng ý thì các tính năng cần tài khoản sẽ dừng lại.",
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
        <LeaderboardSwitch user={user} isLocked={isLocked} />
      </SettingsRow>
      <SettingsRow name="consents">
        <ConsentSection user={user} session={session} />
      </SettingsRow>
      <SettingsRow name="data">
        <Text as="p" display="block" className="mb-3.5">
          Có hồ sơ, tài liệu đã góp, vote, tài liệu đã lưu, báo cáo, yêu cầu tài
          liệu, những lần đồng ý và hồ sơ gỡ bỏ. Tệp của tài liệu không nằm
          trong đó.
        </Text>
        <ExportData user={user} session={session} isSample={isSample} />
      </SettingsRow>
      <SettingsRow name="deletion">
        <Text as="p" display="block" className="mb-3.5">
          Bạn chọn xóa hẳn tài liệu đã góp, hoặc giữ lại và bỏ tên bạn khỏi đó.
        </Text>
        <DeleteAccount user={user} session={session} />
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
  const { nickname, school, faculty, cohort, showOnLeaderboard } = user;
  return (
    <Switch
      label="Hiện tôi trên bảng xếp hạng"
      description={
        showOnLeaderboard
          ? "Mọi người thấy nickname, trường và điểm của bạn."
          : "Tên bạn đang được ẩn. Điểm của bạn vẫn giữ và vẫn tăng."
      }
      labelPosition="start"
      labelSpacing="spread"
      value={showOnLeaderboard}
      isDisabled={isLocked && !showOnLeaderboard}
      disabledMessage="Tài khoản bị khóa nên chưa bật lại được."
      onChange={(checked) =>
        saveProfile(user.id, {
          nickname,
          school,
          faculty,
          cohort,
          showOnLeaderboard: checked,
        })
      }
    />
  );
}
