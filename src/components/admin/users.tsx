"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@astryxdesign/core/SegmentedControl";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { useToast } from "@astryxdesign/core/Toast";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { UserAvatar } from "@/components/user-avatar";
import {
  canModerateUser,
  getAccountLabel,
  getAccountState,
  type LockDraft,
} from "@/lib/admin-forms";
import { stripSamplePrefix } from "@/lib/format";
import { schoolLabels } from "@/lib/labels";
import { normalizeText } from "@/lib/search";
import { useSession } from "@/lib/session/session-provider";
import type { User } from "@/lib/types";
import type { AdminAccounts } from "./admin-types";
import { AccountForm } from "./account-form";
import { useAdminData } from "./admin-context";
import { useAccounts } from "./admin-data";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { ListLoading } from "./list-loading";
import { useAdminTask } from "./use-admin-task";

const filters = [
  { value: "all", label: "Tất cả" },
  { value: "warning", label: "Cảnh cáo" },
  { value: "locked", label: "Khóa" },
] as const;
type Filter = (typeof filters)[number]["value"];

const stateOrder = { locked: 0, warning: 1, normal: 2 } as const;
const stateTones = {
  locked: "overdue",
  warning: "near",
  normal: undefined,
} as const;

export function AdminUsers() {
  const { users, moderate } = useAccounts();
  if (users.status === "ready") {
    return (
      <UserList
        users={users.value}
        moderate={moderate}
        onReload={users.reload}
      />
    );
  }
  return (
    <>
      <AdminHeader title="Tài khoản" />
      <ListLoading
        error={users.status === "failed" ? users.error : null}
        onRetry={users.status === "failed" ? users.retry : () => undefined}
      />
    </>
  );
}

function UserList({
  users,
  moderate,
  onReload,
}: {
  users: readonly User[];
  moderate: AdminAccounts["moderate"];
  onReload: () => void;
}) {
  const { now } = useAdminData();
  const { isBusy, run } = useAdminTask();
  const adminId = useSession().user?.id ?? "";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const dialog = useDialogTarget<User>();
  const showToast = useToast();

  const rows = users.map((user) => ({
    user,
    state: getAccountState(user, now),
  }));
  const count = (value: Filter) =>
    value === "all"
      ? rows.length
      : rows.filter(({ state }) => state === value).length;
  const needle = normalizeText(query);
  const shown = rows
    .filter(
      ({ user, state }) =>
        (filter === "all" || state === filter) &&
        normalizeText(user.nickname).includes(needle),
    )
    .toSorted((a, b) => stateOrder[a.state] - stateOrder[b.state]);

  const save = async (user: User, draft: LockDraft) => {
    const isDone = await run(
      () => moderate(user, draft),
      () => {
        dialog.close();
        onReload();
      },
    );
    if (!isDone) return;
    dialog.close();
    showToast({ body: `Đã xử lý tài khoản ${user.nickname}` });
  };

  return (
    <>
      <AdminHeader title="Tài khoản" />
      <div className="admin-tools">
        <div className="admin-search">
          <TextInput
            type="search"
            label="Tìm theo nickname"
            isLabelHidden
            placeholder="Tìm theo nickname"
            startIcon="search"
            size="lg"
            hasClear
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={setQuery}
            width="100%"
          />
        </div>
        <SegmentedControl
          label="Mức xử lý"
          size="lg"
          value={filter}
          onChange={(value) =>
            setFilter(
              filters.find((item) => item.value === value)?.value ?? "all",
            )
          }
        >
          {filters.map(({ value, label }) => (
            <SegmentedControlItem
              key={value}
              value={value}
              label={`${label} ${count(value)}`}
            />
          ))}
        </SegmentedControl>
      </div>
      <VisuallyHidden role="status">{shown.length} tài khoản</VisuallyHidden>
      <div className="admin-card">
        {shown.length === 0 ? (
          <EmptyState
            headingLevel={2}
            title="Không có tài khoản nào khớp"
            description="Thử nickname khác hoặc đổi mức xử lý."
            actions={
              <Button
                size="lg"
                label="Xem tất cả tài khoản"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              />
            }
          />
        ) : (
          <ul className="admin-rows">
            {shown.map(({ user, state }) => (
              <li key={user.id} className="admin-row user-row">
                <UserAvatar
                  userId={user.id}
                  nickname={user.nickname}
                  avatarUrl={user.avatarUrl}
                  school={user.school}
                  size={48}
                  isDecorative
                />
                <div className="user-name">
                  <Text as="p" display="block" weight="semibold">
                    {user.nickname}
                  </Text>
                  {state !== "normal" && user.lock !== null && (
                    <Text as="p" display="block" color="secondary">
                      {stripSamplePrefix(user.lock.reason)}
                    </Text>
                  )}
                </div>
                <div className="user-facts">
                  <Text color="secondary">{schoolLabels[user.school]}</Text>
                  <span data-tone={stateTones[state]} className="admin-chip">
                    {getAccountLabel(user, now)}
                  </span>
                </div>
                {canModerateUser(user, adminId) && (
                  <Button
                    size="lg"
                    label="Xử lý"
                    aria-label={`Xử lý tài khoản ${user.nickname}`}
                    aria-haspopup="dialog"
                    onClick={() => dialog.open(user)}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <AdminDialog
        title={`Xử lý tài khoản ${dialog.target?.nickname ?? ""}`}
        isOpen={dialog.isOpen}
        onClose={dialog.close}
      >
        {dialog.target !== null && (
          <AccountForm
            key={dialog.attempt}
            user={dialog.target}
            now={now}
            isPending={isBusy}
            onCancel={dialog.close}
            onSave={(draft) => {
              if (dialog.target !== null) void save(dialog.target, draft);
            }}
          />
        )}
      </AdminDialog>
    </>
  );
}
