"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { useToast } from "@astryxdesign/core/Toast";
import { LibraryCard } from "@/components/account/library-card";
import {
  RequireAccount,
  type AccountPageProps,
} from "@/components/account/require-account";
import { EmptyShelf } from "@/components/empty-shelf";
import { CatPeek } from "@/components/illustrations/cats";
import { LoadingCopy } from "@/components/loading-copy";
import { ConfirmDialog } from "@/components/site/confirm-dialog";
import { UploadButton } from "@/components/site/upload-button";
import type { Contribution, DocumentView } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";
import { getRankingTermLabel, type RankingTerm } from "@/lib/scoring";
import { useBookmarks } from "@/lib/session/document-reactions";
import {
  deleteDocument,
  useContributions,
  useDeletedDocuments,
} from "@/lib/session/own-documents";
import { useOwnPoints, useOwnStanding } from "@/lib/session/own-standing";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { BookmarkRow } from "./bookmark-row";
import { ContributionRow } from "./contribution-row";

type LibraryTab = "contributed" | "saved";

interface LibraryPanelProps {
  /** Mọi tài liệu công khai, để tìm ra những tài liệu đã lưu. */
  documents: DocumentView[];
  term: RankingTerm;
  isSample: boolean;
}

const parseTab = (value: string | null): LibraryTab =>
  value === "saved" ? "saved" : "contributed";

const openTab = (tab: LibraryTab) =>
  writeSearch(buildSearch({ tab: tab === "saved" ? tab : null }), "push");

interface FolderProps {
  tab: LibraryTab;
  contributions: Contribution[];
  /** Gồm cả tài liệu vừa bỏ lưu, để còn hoàn tác. */
  bookmarks: { document: DocumentView; isSaved: boolean }[];
  isSample: boolean;
  onTabChange: (tab: LibraryTab) => void;
  onDelete: (document: DocumentView) => void;
  onSavedChange: (id: string, isSaved: boolean) => void;
}

function LibraryFolder({
  tab,
  contributions,
  bookmarks,
  isSample,
  onTabChange,
  onDelete,
  onSavedChange,
}: FolderProps) {
  const tabs = [
    { value: "contributed", label: "Đã góp", count: contributions.length },
    {
      value: "saved",
      label: "Đã lưu",
      count: bookmarks.filter(({ isSaved }) => isSaved).length,
    },
  ] as const;
  const isEmpty =
    (tab === "contributed" ? contributions : bookmarks).length === 0;

  return (
    <div>
      <div role="group" aria-label="Tủ tài liệu" className="folder-frame">
        <div className="folder-tabs">
          {tabs.map(({ value, label, count }) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === tab}
              onClick={() => onTabChange(value)}
              className="folder-tab"
            >
              {label} {count}
            </button>
          ))}
        </div>
        {!isEmpty && (
          <div aria-hidden data-poke="" className="folder-cat">
            <CatPeek />
          </div>
        )}
      </div>
      <div className="folder-panel library-panel">
        {tab === "contributed" ? (
          <ul>
            {contributions.map((contribution) => (
              <li key={contribution.document.id}>
                <ContributionRow
                  contribution={contribution}
                  onDelete={onDelete}
                />
              </li>
            ))}
          </ul>
        ) : (
          <ul>
            {bookmarks.map(({ document, isSaved }) => (
              <li key={document.id}>
                <BookmarkRow
                  document={document}
                  isSaved={isSaved}
                  onSavedChange={(value) => onSavedChange(document.id, value)}
                />
              </li>
            ))}
          </ul>
        )}
        {isEmpty && tab === "contributed" && (
          <EmptyShelf
            title="Bạn chưa góp tài liệu nào"
            description="Đề cũ, bài lab hay vở ghi của bạn đều giúp được người học sau."
          >
            <UploadButton size="lg" className="px-5" />
          </EmptyShelf>
        )}
        {isEmpty && tab === "saved" && (
          <EmptyShelf
            title="Bạn chưa lưu tài liệu nào"
            description="Mở một tài liệu rồi bấm Lưu, nó sẽ nằm ở đây."
          >
            <Button
              variant="primary"
              size="lg"
              label="Xem các môn học"
              href="/courses"
              className="px-5"
            />
          </EmptyShelf>
        )}
        {isSample && !isEmpty && (
          <Text as="p" display="block" color="secondary" className="mt-4">
            Dữ liệu mẫu
          </Text>
        )}
      </div>
    </div>
  );
}

const doNothing = () => undefined;

export function LibraryPanelFallback({
  documents,
  isSample,
}: LibraryPanelProps) {
  return (
    <LoadingCopy>
      <div className="library-grid">
        <LibraryFolder
          tab="contributed"
          contributions={documents.slice(0, 4).map((document) => ({
            document,
            daysUntilDeletion: null,
            isDisputed: false,
            disputeId: null,
          }))}
          bookmarks={[]}
          isSample={isSample}
          onTabChange={doNothing}
          onDelete={doNothing}
          onSavedChange={doNothing}
        />
        <LibraryCard
          id=""
          avatarUrl={null}
          nickname=""
          school={null}
          faculty=""
          cohort=""
        />
      </div>
    </LoadingCopy>
  );
}

/** Phải nằm trong Suspense. */
export function LibraryPanel(props: LibraryPanelProps) {
  return (
    <RequireAccount fallback={<LibraryPanelFallback {...props} />}>
      {({ user }) => <LibraryContent {...props} user={user} />}
    </RequireAccount>
  );
}

function LibraryContent({
  documents,
  term,
  isSample,
  user,
}: LibraryPanelProps & Pick<AccountPageProps, "user">) {
  const tab = parseTab(useSearchParams().get("tab"));
  const folderRef = useRef<HTMLDivElement>(null);
  const showToast = useToast();
  const contributions = useContributions();
  const deleted = useDeletedDocuments();
  const { isSaved, setIsSaved } = useBookmarks();
  const [removedIds, setRemovedIds] = useState<readonly string[]>([]);
  const [deleting, setDeleting] = useState<DocumentView | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const bookmarks = documents
    .filter(({ id }) => deleted[id] === undefined)
    .map((document) => ({ document, isSaved: isSaved(document.id) }))
    .filter((item) => item.isSaved || removedIds.includes(item.document.id));

  const confirmDelete = () => {
    if (deleting === null) return;
    flushSync(() => setIsDeleteOpen(false));
    deleteDocument(deleting.id);
    showToast({ body: `Đã xóa “${stripSamplePrefix(deleting.title)}”` });
    // Nút Xóa đi cùng tài liệu, nên focus về tab đang mở.
    folderRef.current
      ?.querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.focus();
  };

  return (
    <div className="library-grid">
      <div ref={folderRef} className="min-w-0">
        <LibraryFolder
          tab={tab}
          contributions={contributions}
          bookmarks={bookmarks}
          isSample={isSample}
          onTabChange={(next) => {
            setRemovedIds([]);
            openTab(next);
          }}
          onDelete={(document) => {
            setDeleting(document);
            setIsDeleteOpen(true);
          }}
          onSavedChange={(id, value) => {
            setRemovedIds((ids) =>
              value ? ids.filter((item) => item !== id) : [...ids, id],
            );
            setIsSaved(id, value);
          }}
        />
      </div>
      <OwnCard user={user} term={term} />
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Xóa tài liệu này?"
        confirmLabel="Xóa tài liệu"
        cancelLabel="Giữ lại"
        onConfirm={confirmDelete}
      >
        <Text as="p" wordBreak="break-word">
          {deleting !== null && getDeleteWarning(deleting)}
        </Text>
      </ConfirmDialog>
    </div>
  );
}

function getDeleteWarning({ title, status }: DocumentView): string {
  const name = `“${stripSamplePrefix(title)}”`;
  return status === "published"
    ? `${name} sẽ biến mất với mọi người. Bạn mất hết điểm của tài liệu này và không khôi phục lại được.`
    : `${name} cùng tệp đã gửi sẽ bị xóa và không khôi phục lại được. Mọi điểm của tài liệu này cũng mất.`;
}

function OwnCard({
  user,
  term,
}: Pick<AccountPageProps, "user"> & { term: RankingTerm }) {
  const points = useOwnPoints(term);
  const rank = useOwnStanding(term, [])?.rank ?? null;
  return (
    <div className="library-side">
      <LibraryCard {...user}>
        <p className="library-points">
          <span className="library-points-value">{points}</span> điểm
        </p>
        <Text as="p" display="block" color="secondary">
          {getRankingTermLabel(term)}
          {rank !== null && `, đang hạng ${rank}`}
        </Text>
      </LibraryCard>
      <Link
        href="/leaderboard"
        weight="semibold"
        hasUnderline
        className="library-ranking"
      >
        Xem bảng xếp hạng
      </Link>
    </div>
  );
}
