import { useCallback, useState } from "react";
import { usePagedList, type PagedList } from "@/components/use-paged-list";
import {
  deleteDocument as sendDeletion,
  getAllPages,
  getBookmarks,
  getOwnDisputes,
  getOwnDocuments,
} from "@/lib/client-api";
import type { Contribution, DocumentView } from "@/lib/data";
import { toContribution } from "@/lib/own-documents";
import { changeBookmark, isBookmarked, markSaved } from "./account-reactions";
import { useBookmarks } from "./document-reactions";
import { isMockMode } from "./mock-mode";
import {
  deleteDocument,
  useContributions,
  useDeletedDocuments,
} from "./own-documents";

type ListState<T> = Omit<PagedList<T>, "update">;

export interface OwnLibrary {
  contributions: ListState<Contribution>;
  /** Gồm cả tài liệu vừa bỏ lưu, để còn hoàn tác. */
  bookmarks: ListState<{ document: DocumentView; isSaved: boolean }>;
  /** Ném lỗi khi chưa xóa được. */
  remove: (id: string) => Promise<void>;
  /** Đổi ngay trên trang, lỗi thì trả lại như cũ rồi ném lỗi ra. */
  setIsSaved: (id: string, isSaved: boolean) => Promise<void>;
  /** Bỏ hẳn những dòng vừa bỏ lưu. */
  forgetRemoved: () => void;
}

async function loadContributions(query: string, signal?: AbortSignal) {
  const [documents, disputes] = await Promise.all([
    getOwnDocuments(query, signal),
    getAllPages((page) => getOwnDisputes(page, signal)),
  ]);
  const now = new Date().toISOString();
  return documents.map((document) => ({
    id: document.id,
    ...toContribution(document, disputes, now),
  }));
}

function useAccountLibrary(userId: string): OwnLibrary {
  const documents = usePagedList(loadContributions);
  const [removedIds, setRemovedIds] = useState<readonly string[]>([]);
  const loadBookmarks = useCallback(
    async (query: string, signal?: AbortSignal) => {
      const items = await getBookmarks(query, signal);
      items.forEach(({ id }) => markSaved(userId, id));
      return items;
    },
    [userId],
  );
  // Máy chủ không còn đếm những dòng vừa bỏ lưu.
  const saved = usePagedList(loadBookmarks, ({ id }) =>
    isBookmarked(userId, id),
  );
  const mark = (id: string, isSaved: boolean) =>
    setRemovedIds((ids) =>
      isSaved ? ids.filter((item) => item !== id) : [...ids, id],
    );

  return {
    contributions: {
      ...documents,
      // Bản đang tải lên dở không hiện, nhưng vẫn phải đếm khi xem thêm.
      items: documents.items.filter(
        ({ document }) => document.status !== "uploading",
      ),
    },
    bookmarks: {
      ...saved,
      items: saved.items.map((document) => ({
        document,
        isSaved: !removedIds.includes(document.id),
      })),
    },
    remove: async (id) => {
      await sendDeletion(id);
      documents.update((items) => items.filter((item) => item.id !== id));
      saved.update((items) => items.filter((item) => item.id !== id));
    },
    setIsSaved: async (id, isSaved) => {
      mark(id, isSaved);
      try {
        await changeBookmark(userId, id, isSaved);
      } catch (error) {
        mark(id, isBookmarked(userId, id));
        throw error;
      }
    },
    forgetRemoved: () => {
      saved.update((items) =>
        items.filter(({ id }) => !removedIds.includes(id)),
      );
      setRemovedIds([]);
    },
  };
}

const doNothing = () => undefined;
const toLoaded = <T>(items: readonly T[]): ListState<T> => ({
  items,
  isLoading: false,
  error: null,
  hasMore: false,
  isLoadingMore: false,
  loadMore: async () => undefined,
  reload: doNothing,
});

function useMockLibrary(
  _userId: string,
  documents: readonly DocumentView[],
): OwnLibrary {
  const deleted = useDeletedDocuments();
  const { isSaved, setIsSaved } = useBookmarks();
  const [removedIds, setRemovedIds] = useState<readonly string[]>([]);
  const bookmarks = documents
    .filter(({ id }) => deleted[id] === undefined)
    .map((document) => ({ document, isSaved: isSaved(document.id) }))
    .filter((item) => item.isSaved || removedIds.includes(item.document.id));

  return {
    contributions: toLoaded(useContributions()),
    bookmarks: toLoaded(bookmarks),
    remove: async (id) => deleteDocument(id),
    setIsSaved: async (id, value) => {
      setRemovedIds((ids) =>
        value ? ids.filter((item) => item !== id) : [...ids, id],
      );
      setIsSaved(id, value);
    },
    forgetRemoved: () => setRemovedIds([]),
  };
}

/**
 * Tủ tài liệu của người đang đăng nhập. `documents` là tài liệu công khai để tìm
 * ra bài đã lưu, chỉ dùng ở chế độ mẫu.
 */
export const useOwnLibrary: (
  userId: string,
  documents: readonly DocumentView[],
) => OwnLibrary = isMockMode ? useMockLibrary : useAccountLibrary;
