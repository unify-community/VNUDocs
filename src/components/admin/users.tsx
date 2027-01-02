"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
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
import type { AdminAccount } from "@/lib/admin-api";
import type { User } from "@/lib/types";
import type { AdminAccounts } from "./admin-types";
import { AccountForm } from "./account-form";
import { useAdminData } from "./admin-context";
import { useAccounts } from "./admin-data";
import { AdminDialog, useDialogTarget } from "./admin-dialog";
import { AdminHeader } from "./admin-frame";
import { ListLoading } from "./list-loading";
import UserDocumentsDialog, { type DocumentOwner } from "./user-documents";
import { useAdminTask } from "./use-admin-task";
import { SanctionHistory } from "./sanction-history";

/** Quyền cao đứng trước, danh sách cũng xếp theo đúng thứ tự này. */
const roles = [
  { value: "admin", label: "Quản trị viên" },
  { value: "student", label: "Sinh viên" },
] as const satisfies readonly { value: User["role"]; label: string }[];
type RoleFilter = "all" | User["role"];

const filters = [
  { value: "all", label: "Mọi mức" },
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
  users: readonly AdminAccount[];
  moderate: AdminAccounts["moderate"];
  onReload: () => void;
}) {
  const { now } = useAdminData();
  const { isBusy, run } = useAdminTask();
  const adminId = useSession().user?.id ?? "";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [role, setRole] = useState<RoleFilter>("all");
  const dialog = useDialogTarget<User>();
  const documents = useDialogTarget<DocumentOwner>();
  const history = useDialogTarget<User>();
  const showToast = useToast();

  const rows = users.map((user) => ({
    user,
    state: getAccountState(user, now),
  }));
  const inRole = rows.filter(
    ({ user }) => role === "all" || user.role === role,
  );
  const count = (value: Filter) =>
    value === "all"
      ? inRole.length
      : inRole.filter(({ state }) => state === value).length;
  const needle = normalizeText(query);
  const shown = inRole
    .filter(
      ({ user, state }) =>
        (filter === "all" || state === filter) &&
        normalizeText(user.nickname).includes(needle),
    )
    .toSorted((a, b) => stateOrder[a.state] - stateOrder[b.state]);
  const groups = roles
    .map((item) => ({
      ...item,
      members: shown.filter(({ user }) => user.role === item.value),
    }))
    .filter(({ members }) => members.length > 0);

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
          label="Quyền"
          size="lg"
          value={role}
          onChange={(value) =>
            setRole(roles.find((item) => item.value === value)?.value ?? "all")
          }
        >
          <SegmentedControlItem value="all" label={`Tất cả ${rows.length}`} />
          {roles.map(({ value, label }) => (
            <SegmentedControlItem
              key={value}
              value={value}
              label={`${label} ${rows.filter(({ user }) => user.role === value).length}`}
            />
          ))}
        </SegmentedControl>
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
      {shown.length === 0 ? (
        <div className="admin-card">
          <EmptyState
            headingLevel={2}
            title="Không có tài khoản nào khớp"
            description="Thử nickname khác, đổi quyền hoặc đổi mức xử lý."
            actions={
              <Button
                size="lg"
                label="Xem tất cả tài khoản"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                  setRole("all");
                }}
              />
            }
          />
        </div>
      ) : (
        groups.map(({ value, label, members }) => (
          <section
            key={value}
            aria-labelledby={`role-${value}`}
            className="admin-card"
          >
            <Heading
              level={2}
              id={`role-${value}`}
              className="admin-card-title"
            >
              {label} <span className="role-count">{members.length}</span>
            </Heading>
            <ul className="admin-rows long-list">
              {members.map(({ user, state }) => (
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
                    <Text as="p" display="block" color="secondary">
                      Điểm kỳ này: {user.currentTermPoints.toLocaleString("vi-VN")}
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
                  <div className="user-actions">
                    <Button
                      size="lg"
                      label="Tài liệu"
                      aria-label={`Tài liệu của ${user.nickname}`}
                      aria-haspopup="dialog"
                      onClick={() => documents.open(user)}
                    />
                    <Button
                      size="lg"
                      label="Lịch sử"
                      aria-label={`Lịch sử xử lý của ${user.nickname}`}
                      aria-haspopup="dialog"
                      onClick={() => history.open(user)}
                    />
                    {canModerateUser(user, adminId) && (
                      <Button
                        size="lg"
                        label="Xử lý"
                        aria-label={`Xử lý tài khoản ${user.nickname}`}
                        aria-haspopup="dialog"
                        onClick={() => dialog.open(user)}
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <AdminDialog
        title={`Lịch sử xử lý của ${history.target?.nickname ?? ""}`}
        isOpen={history.isOpen}
        onClose={history.close}
      >
        {history.target && (
          <SanctionHistory key={history.attempt} user={history.target} />
        )}
      </AdminDialog>
      {documents.target !== null && (
        <UserDocumentsDialog
          owner={documents.target}
          isOpen={documents.isOpen}
          onClose={documents.close}
        />
      )}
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
