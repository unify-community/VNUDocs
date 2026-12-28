import type { OwnActivity } from "@/lib/account-export";
import type { Vote } from "@/lib/types";
import { countVotes, type VoteChoice } from "@/lib/votes";
import {
  useAccountBookmark,
  useAccountReport,
  useAccountVote,
} from "./account-reactions";
import {
  createRecordStore,
  getOwnItemIds,
  isTrue,
  toUserKey,
} from "./browser-store";
import { isMockMode } from "./mock-mode";
import { bookmarkSeeds, reportSeeds, voteSeeds } from "./mock-source";
import { useSession } from "./session-provider";

// Vote, lưu và báo cáo có sẵn đọc từ mock. Thay đổi mới chỉ nằm trong trình
// duyệt này và được ưu tiên hơn mock.
const voteStore = createRecordStore(
  "vnudocs:mock-votes",
  (value): value is VoteChoice => value === 1 || value === -1 || value === 0,
);
const bookmarkStore = createRecordStore(
  "vnudocs:mock-bookmarks",
  (value) => typeof value === "boolean",
);
const reportStore = createRecordStore("vnudocs:mock-reports", isTrue);

const toKey = ({ userId, documentId }: Pick<Vote, "userId" | "documentId">) =>
  toUserKey(userId, documentId);
const mockVoteValues = new Map(
  voteSeeds.map((vote) => [toKey(vote), vote.value]),
);
const mockBookmarkKeys = new Set(bookmarkSeeds.map(toKey));
const mockReportKeys = new Set(
  reportSeeds.map(({ reporterId, documentId }) =>
    toUserKey(reporterId, documentId),
  ),
);

const useDocumentKey = (documentId: string) => {
  const { user } = useSession();
  return user === null ? null : toUserKey(user.id, documentId);
};

function useMockVote({
  id,
  upvotes,
  downvotes,
}: {
  id: string;
  upvotes: number;
  downvotes: number;
}) {
  const { isRecreated } = useSession();
  const key = useDocumentKey(id);
  const stored = voteStore.useValue();
  const saved: VoteChoice = key === null ? 0 : (mockVoteValues.get(key) ?? 0);
  const choice = key === null ? 0 : (stored[key] ?? (isRecreated ? 0 : saved));
  return {
    choice,
    ...countVotes({ upvotes, downvotes }, saved, choice),
    /** Bấm lại lựa chọn đang có thì bỏ vote. */
    toggleVote: async (value: 1 | -1) => {
      if (key !== null) voteStore.setItem(key, choice === value ? 0 : value);
    },
  };
}

/** Vote của người đang đăng nhập và tổng số vote đã tính cả lựa chọn đó. */
export const useVote = isMockMode ? useMockVote : useAccountVote;

/** Tài liệu người đang đăng nhập đã lưu, ở chế độ mẫu. */
export function useBookmarks() {
  const { user, isRecreated } = useSession();
  const stored = bookmarkStore.useValue();
  return {
    isSaved: (documentId: string) => {
      if (user === null) return false;
      const key = toUserKey(user.id, documentId);
      return stored[key] ?? (!isRecreated && mockBookmarkKeys.has(key));
    },
    setIsSaved: (documentId: string, value: boolean) => {
      if (user !== null) {
        bookmarkStore.setItem(toUserKey(user.id, documentId), value);
      }
    },
  };
}

function useMockBookmark(documentId: string) {
  const { isSaved, setIsSaved } = useBookmarks();
  return {
    isSaved: isSaved(documentId),
    setIsSaved: async (value: boolean) => setIsSaved(documentId, value),
  };
}

export const useBookmark = isMockMode ? useMockBookmark : useAccountBookmark;

function useMockReport(documentId: string) {
  const { isRecreated } = useSession();
  const key = useDocumentKey(documentId);
  const sent = reportStore.useValue();
  return {
    hasReported:
      key !== null &&
      ((!isRecreated && mockReportKeys.has(key)) || sent[key] === true),
    sendReport: async () => {
      if (key !== null) reportStore.setItem(key, true);
    },
  };
}

/** Mỗi tài khoản báo cáo một lần cho mỗi tài liệu. */
export const useDocumentReport = isMockMode ? useMockReport : useAccountReport;

/** Mọi vote, tài liệu đã lưu và đã báo cáo của người đang đăng nhập. */
export function useOwnReactions(): Omit<OwnActivity, "requestedCourseSlugs"> {
  const { user, isRecreated } = useSession();
  const votes = voteStore.useValue();
  const bookmarks = bookmarkStore.useValue();
  const reports = reportStore.useValue();
  if (user === null) {
    return { votes: [], bookmarkedDocumentIds: [], reportedDocumentIds: [] };
  }
  const getIds = (existing: Iterable<string>, stored: object) =>
    getOwnItemIds(
      [...(isRecreated ? [] : existing), ...Object.keys(stored)],
      user.id,
    );
  return {
    votes: getIds(mockVoteValues.keys(), votes).flatMap((documentId) => {
      const key = toUserKey(user.id, documentId);
      const value = votes[key] ?? mockVoteValues.get(key) ?? 0;
      return value === 0 ? [] : [{ documentId, value }];
    }),
    bookmarkedDocumentIds: getIds(mockBookmarkKeys, bookmarks).filter(
      (documentId) => bookmarks[toUserKey(user.id, documentId)] !== false,
    ),
    reportedDocumentIds: getIds(mockReportKeys, reports),
  };
}

/** Xóa vote, lưu và báo cáo của một tài khoản vừa bị xóa. */
export function removeReactions(userId: string) {
  const isOwn = (key: string) => key.startsWith(toUserKey(userId, ""));
  voteStore.removeItems(isOwn);
  bookmarkStore.removeItems(isOwn);
  reportStore.removeItems(isOwn);
}
