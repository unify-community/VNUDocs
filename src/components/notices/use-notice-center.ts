"use client";

import { useCallback, useState } from "react";
import { useLoaded, type Loaded } from "@/components/use-loaded";
import {
  getAccountNotices,
  getAnnouncements,
  seeAccountNotices,
} from "@/lib/client-api";
import type { AccountNotices, Announcement } from "@/lib/notices";
import { useSeenAnnouncements } from "@/lib/seen-announcements";
import { isMockMode } from "@/lib/session/mock-mode";
import {
  seeMockNotices,
  useMockAccountNotices,
  useMockAnnouncements,
} from "@/lib/session/notice-store";
import { useSession } from "@/lib/session/session-provider";

export type NoticeTab = "site" | "account";

interface NoticeSource {
  site: Loaded<Announcement[]>;
  account: Loaded<AccountNotices>;
  /** Đọc lại cả hai mục, tin cũ vẫn hiện trong lúc chờ. */
  refresh: () => void;
  see: (seenAt: string) => Promise<void>;
}

/** Khách và người chưa thiết lập hồ sơ thì không có thông báo tài khoản. */
function useReaderId() {
  const { isReady, user, setupStep } = useSession();
  return isReady && user !== null && setupStep === null ? user.id : null;
}

const noNotices: AccountNotices = { seenAt: null, items: [] };

function useRealNotices(): NoticeSource {
  const readerId = useReaderId();
  const site = useLoaded(getAnnouncements);
  const account = useLoaded(
    useCallback(
      async (signal: AbortSignal) =>
        readerId === null ? noNotices : getAccountNotices(signal),
      [readerId],
    ),
  );
  const refresh = () => {
    for (const source of [site, account]) {
      if (source.status === "ready") source.reload();
      else if (source.status === "failed") source.retry();
    }
  };
  return { site, account, refresh, see: seeAccountNotices };
}

const doNothing = () => undefined;

function useMockNotices(): NoticeSource {
  const readerId = useReaderId();
  const site = useMockAnnouncements();
  const account = useMockAccountNotices(readerId);
  return {
    site: { status: "ready", value: site, reload: doNothing },
    account: { status: "ready", value: account, reload: doNothing },
    refresh: doNothing,
    see: async (seenAt) => {
      if (readerId !== null) seeMockNotices(readerId, seenAt);
    },
  };
}

const useNotices = isMockMode ? useMockNotices : useRealNotices;

const isAfter = (at: string, seenAt: string | null) =>
  seenAt === null || Date.parse(at) > Date.parse(seenAt);

/** Dữ liệu và trạng thái mở của bảng thông báo, navbar giữ một bản duy nhất. */
export function useNoticeCenter() {
  const { site, account, refresh, see } = useNotices();
  const readerId = useReaderId();
  const seenIds = useSeenAnnouncements();
  /** Mốc vừa xem trong trang này, khi máy chủ chưa kịp trả mốc mới. */
  const [localSeen, setLocalSeen] = useState<Record<string, string>>({});
  const [board, setBoard] = useState<{
    isOpen: boolean;
    /** Đổi mỗi lần mở, để bảng bắt đầu lại từ danh sách. */
    attempt: number;
    /** Đã đổi mục trong lần mở này, để nội dung trượt theo hướng của mục. */
    hasSwitched: boolean;
    tab: NoticeTab;
    /** Mốc đã xem lúc mở, để chấm mới còn lại tới khi đóng bảng. */
    seenAt: string | null;
  }>({
    isOpen: false,
    attempt: 0,
    hasSwitched: false,
    tab: "site",
    seenAt: null,
  });

  const stored = account.status === "ready" ? account.value.seenAt : null;
  const local = readerId === null ? undefined : localSeen[readerId];
  const seenAt = local !== undefined && isAfter(local, stored) ? local : stored;
  const siteItems = site.status === "ready" ? site.value : [];
  const accountItems = account.status === "ready" ? account.value.items : [];
  const unreadSite = siteItems.filter(({ id }) => !seenIds.includes(id)).length;
  const unreadAccount = accountItems.filter(({ at }) =>
    isAfter(at, seenAt),
  ).length;
  const newestAt = accountItems[0]?.at;

  return {
    site,
    account,
    readerId,
    seenIds,
    board,
    unreadSite,
    unreadAccount,
    unread: unreadSite + unreadAccount,
    isNewForAccount: (at: string) => isAfter(at, board.seenAt),
    open: () => {
      refresh();
      setBoard(({ attempt }) => ({
        isOpen: true,
        attempt: attempt + 1,
        hasSwitched: false,
        tab: unreadAccount > 0 && unreadSite === 0 ? "account" : "site",
        seenAt,
      }));
    },
    close: () => setBoard((current) => ({ ...current, isOpen: false })),
    selectTab: (tab: NoticeTab) =>
      setBoard((current) => ({ ...current, tab, hasSwitched: true })),
    /** Đã nhìn thấy danh sách của tài khoản, ghi mốc của tin mới nhất. */
    seeAccount: () => {
      if (readerId === null || newestAt === undefined || unreadAccount === 0)
        return;
      setLocalSeen((current) => ({ ...current, [readerId]: newestAt }));
      // Chưa ghi được thì lần tải trang sau chấm mới hiện lại, không cần báo lỗi.
      see(newestAt).catch(doNothing);
    },
  };
}
export type NoticeCenter = ReturnType<typeof useNoticeCenter>;
