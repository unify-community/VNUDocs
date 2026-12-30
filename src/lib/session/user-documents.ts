import { useCallback, useMemo } from "react";
import { useLoaded, type Loaded } from "@/components/use-loaded";
import { getUserDocuments, type UserDocument } from "@/lib/admin-api";
import { getEffectiveVotes } from "@/lib/scoring";
import { useDocumentChanges } from "./document-changes";
import { isMockMode } from "./mock-mode";
import {
  bookmarkSeeds,
  courseSeeds,
  documentSeeds,
  userSeeds,
  voteSeeds,
} from "./mock-source";
import { useDeletedDocuments } from "./own-documents";

const useRealUserDocuments = (userId: string) =>
  useLoaded(
    useCallback(
      (signal: AbortSignal) => getUserDocuments(userId, signal),
      [userId],
    ),
  );

function useMockUserDocuments(userId: string): Loaded<UserDocument[]> {
  const deleted = useDeletedDocuments();
  const applyChanges = useDocumentChanges();
  const value = useMemo(() => {
    const votes = getEffectiveVotes(voteSeeds, userSeeds).filter(
      (vote) => vote.userId !== userId,
    );
    return documentSeeds
      .filter((item) => item.uploaderId === userId && !deleted[item.id])
      .map(applyChanges)
      .filter(({ status }) => status !== "uploading")
      .toSorted((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
      .map(({ id, title, type, status, courseSlug, uploadedAt }) => {
        const count = (vote: 1 | -1) =>
          votes.filter((v) => v.documentId === id && v.value === vote).length;
        return {
          id,
          title,
          type,
          status,
          uploadedAt,
          courseName:
            courseSeeds.find(({ slug }) => slug === courseSlug)?.name ??
            courseSlug,
          upvotes: count(1),
          downvotes: count(-1),
          // Dữ liệu mẫu không có lượt tải.
          downloads: 0,
          bookmarks: bookmarkSeeds.filter((b) => b.documentId === id).length,
        };
      });
  }, [applyChanges, deleted, userId]);
  return { status: "ready", value, reload: () => undefined };
}

/** Tài liệu một người đã gửi, kèm số liệu. Chỉ gọi khi người xem là quản trị viên. */
export const useUserDocuments: (userId: string) => Loaded<UserDocument[]> =
  isMockMode ? useMockUserDocuments : useRealUserDocuments;
