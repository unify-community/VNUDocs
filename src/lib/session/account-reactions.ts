import { useEffect } from "react";
import {
  getInteraction,
  sendBookmark,
  sendReport,
  sendVote,
} from "@/lib/client-api";
import type { ReportDraft } from "@/lib/report";
import { countVotes, type VoteChoice } from "@/lib/votes";
import { toUserKey } from "./browser-store";
import { useSession } from "./session-context";
import { createSyncedStore } from "./synced-store";
import { refreshOnReturn } from "./refresh-on-return";

// Vote, lưu và báo cáo của tài khoản thật. Đăng xuất thì tải lại cả trang nên
// không còn gì trong bộ nhớ.
const votes = createSyncedStore<VoteChoice>();
/** Vote đã nằm trong số đếm của trang, theo tài liệu và số đếm đó. */
const countedVotes = createSyncedStore<VoteChoice>();
const ownership = createSyncedStore<boolean>();
const bookmarks = createSyncedStore<boolean>();
const reports = createSyncedStore<boolean>();
const loading = new Map<string, Promise<VoteChoice>>();

/** Đọc vote và lưu của một tài liệu, nhiều nơi gọi cùng lúc thì đọc một lần. */
export function loadInteraction(
  key: string,
  documentId: string,
): Promise<VoteChoice> {
  const running = loading.get(key);
  if (running !== undefined) return running;
  const setOwner = ownership.startLoad(key);
  const setVote = votes.startLoad(key);
  const setBookmark = bookmarks.startLoad(key);
  const result = getInteraction(documentId)
    .then(({ vote, bookmarked, isOwn }) => {
      setOwner(isOwn);
      setVote(vote ?? 0);
      setBookmark(bookmarked);
      return vote ?? 0;
    })
    .finally(() => loading.delete(key));
  loading.set(key, result);
  return result;
}

/** null khi người xem chưa có gì để tải: khách, bị khóa hoặc chưa thiết lập. */
function useAccountKey(documentId: string): string | null {
  const { status, user, setupStep } = useSession();
  return status === "active" && user !== null && setupStep === null
    ? toUserKey(user.id, documentId)
    : null;
}

function useInteraction(key: string | null, id: string) {
  useEffect(() => {
    if (key === null) return;
    return refreshOnReturn(() => {
      void loadInteraction(key, id).catch(() => undefined);
    });
  }, [key, id]);
}

export function useAccountVote({
  id,
  upvotes,
  downvotes,
}: {
  id: string;
  upvotes: number;
  downvotes: number;
}) {
  const key = useAccountKey(id);
  useInteraction(key, id);
  const countKey = key === null ? null : `${key}:${upvotes}:${downvotes}`;
  const isOwn = ownership.useItem(key) ?? false;
  const choice = votes.useItem(key) ?? 0;
  const counted = countedVotes.useItem(countKey) ?? choice;
  useEffect(() => {
    if (key === null || countKey === null) return;
    loadInteraction(key, id).then(
      (vote) => {
        // Cùng số đếm cũ thì vote đã tính trong đó vẫn là vote cũ.
        if (countedVotes.get(countKey) === undefined) {
          countedVotes.startLoad(countKey)(vote);
        }
      },
      // Chưa đọc được thì lần bấm đầu tiên sẽ đọc lại và báo lỗi.
      () => undefined,
    );
  }, [key, countKey, id]);
  return {
    isOwn,
    choice,
    ...countVotes({ upvotes, downvotes }, counted, choice),
    /** Bấm lại lựa chọn đang có thì bỏ vote. */
    toggleVote: async (value: 1 | -1) => {
      if (key === null || countKey === null) return;
      if (votes.get(key) === undefined) {
        const vote = await loadInteraction(key, id);
        countedVotes.startLoad(countKey)(vote);
      }
      await votes.change(key, choice === value ? 0 : value, (next) =>
        sendVote(id, next),
      );
    },
  };
}

/** Danh sách đã lưu vừa đọc về cho biết tài liệu này đang được lưu. */
export const markSaved = (userId: string, documentId: string) =>
  bookmarks.startLoad(toUserKey(userId, documentId))(true);

export const isBookmarked = (userId: string, documentId: string) =>
  bookmarks.get(toUserKey(userId, documentId)) === true;

/** Tài liệu phải có trong danh sách đã đọc. */
export const changeBookmark = (
  userId: string,
  documentId: string,
  value: boolean,
) =>
  bookmarks.change(toUserKey(userId, documentId), value, (next) =>
    sendBookmark(documentId, next),
  );

export function useAccountBookmark(documentId: string) {
  const key = useAccountKey(documentId);
  useInteraction(key, documentId);
  const isSaved = bookmarks.useItem(key) ?? false;
  useEffect(() => {
    if (key !== null) loadInteraction(key, documentId).catch(() => undefined);
  }, [key, documentId]);
  return {
    isSaved,
    setIsSaved: async (value: boolean) => {
      if (key === null) return;
      if (bookmarks.get(key) === undefined) {
        await loadInteraction(key, documentId);
      }
      await bookmarks.change(key, value, (next) =>
        sendBookmark(documentId, next),
      );
    },
  };
}

/** Máy chủ chưa cho biết đã báo cáo hay chưa, nên chỉ nhớ tới khi tải lại trang. */
export function useAccountReport(documentId: string) {
  const key = useAccountKey(documentId);
  return {
    hasReported: reports.useItem(key) ?? false,
    sendReport: async ({ reason, details }: ReportDraft) => {
      if (key === null || reason === null) return;
      await sendReport(documentId, { reason, details });
      reports.startLoad(key)(true);
    },
  };
}
