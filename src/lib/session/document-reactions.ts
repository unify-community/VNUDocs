import { mockBookmarks, mockReports } from "@/lib/data/mock/activity";
import { mockVotes } from "@/lib/data/mock/votes";
import type { Vote } from "@/lib/types";
import { countVotes, type VoteChoice } from "@/lib/votes";
import { createRecordStore, isTrue, toUserKey } from "./browser-store";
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
  mockVotes.map((vote) => [toKey(vote), vote.value]),
);
const mockBookmarkKeys = new Set(mockBookmarks.map(toKey));
const mockReportKeys = new Set(
  mockReports.map(({ reporterId, documentId }) =>
    toUserKey(reporterId, documentId),
  ),
);

const useDocumentKey = (documentId: string) => {
  const { user } = useSession();
  return user === null ? null : toUserKey(user.id, documentId);
};

/** Vote của người đang đăng nhập và tổng số vote đã tính cả lựa chọn đó. */
export function useVote({
  id,
  upvotes,
  downvotes,
}: {
  id: string;
  upvotes: number;
  downvotes: number;
}) {
  const key = useDocumentKey(id);
  const stored = voteStore.useValue();
  const saved: VoteChoice = key === null ? 0 : (mockVoteValues.get(key) ?? 0);
  const choice = key === null ? 0 : (stored[key] ?? saved);
  return {
    choice,
    ...countVotes({ upvotes, downvotes }, saved, choice),
    /** Bấm lại lựa chọn đang có thì bỏ vote. */
    toggleVote: (value: 1 | -1) => {
      if (key !== null) voteStore.setItem(key, choice === value ? 0 : value);
    },
  };
}

export function useBookmark(documentId: string) {
  const key = useDocumentKey(documentId);
  const stored = bookmarkStore.useValue();
  const isSaved = key !== null && (stored[key] ?? mockBookmarkKeys.has(key));
  return {
    isSaved,
    setIsSaved: (value: boolean) => {
      if (key !== null) bookmarkStore.setItem(key, value);
    },
  };
}

/** Mỗi tài khoản báo cáo một lần cho mỗi tài liệu. */
export function useDocumentReport(documentId: string) {
  const key = useDocumentKey(documentId);
  const sent = reportStore.useValue();
  return {
    hasReported:
      key !== null && (mockReportKeys.has(key) || sent[key] === true),
    sendReport: () => {
      if (key !== null) reportStore.setItem(key, true);
    },
  };
}
