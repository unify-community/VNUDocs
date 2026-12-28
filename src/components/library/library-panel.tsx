"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Spinner } from "@astryxdesign/core/Spinner";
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
import { FileDialog } from "@/components/documents/file-dialog";
import { LoadError } from "@/components/load-error";
import { LoadMore } from "@/components/load-more";
import { useErrorToast } from "@/components/use-error-toast";
import type {
  ContributedDocument,
  Contribution,
  DocumentView,
} from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";
import {
  getRankingTerm,
  getRankingTermLabel,
  type RankingTerm,
} from "@/lib/scoring";
import { useOwnLibrary, type OwnLibrary } from "@/lib/session/own-library";
import { useOwnRanking } from "@/lib/session/own-standing";
import { buildSearch, writeSearch } from "@/lib/url-filters";
import { BookmarkRow } from "./bookmark-row";
import { ContributionRow } from "./contribution-row";
import { poke } from "@/components/motion/play-props";

type LibraryTab = "contributed" | "saved";

interface LibraryPanelProps {
  /** null khi đọc từ API. */
  sample: {
    /** Mọi tài liệu công khai, để tìm ra những tài liệu đã lưu. */
    documents: readonly DocumentView[];
    term: RankingTerm;
  } | null;
}

const noDocuments: readonly DocumentView[] = [];

const parseTab = (value: string | null): LibraryTab =>
  value === "saved" ? "saved" : "contributed";

const openTab = (tab: LibraryTab) =>
  writeSearch(buildSearch({ tab: tab === "saved" ? tab : null }), "push");

interface FolderProps extends Pick<OwnLibrary, "contributions" | "bookmarks"> {
  tab: LibraryTab;
  isSample: boolean;
  onTabChange: (tab: LibraryTab) => void;
  onOpenFile: (document: ContributedDocument) => void;
  onDelete: (document: ContributedDocument) => void;
  onSavedChange: (id: string, isSaved: boolean) => void;
}

/** Còn trang chưa đọc thì chỉ biết là có từng này trở lên. */
const toCount = (count: number, hasMore: boolean) =>
  hasMore ? `${count}+` : `${count}`;

function LibraryFolder({
  tab,
  contributions,
  bookmarks,
  isSample,
  onTabChange,
  onOpenFile,
  onDelete,
  onSavedChange,
}: FolderProps) {
  const savedCount = bookmarks.items.filter(({ isSaved }) => isSaved).length;
  const tabs = [
    {
      value: "contributed",
      label: "Đã góp",
      list: contributions,
      count: contributions.items.length,
    },
    { value: "saved", label: "Đã lưu", list: bookmarks, count: savedCount },
  ] as const;
  const list = tab === "contributed" ? contributions : bookmarks;
  const isReady = !list.isLoading && list.error === null;
  const isEmpty = isReady && list.items.length === 0 && !list.hasMore;

  return (
    <div>
      <div role="group" aria-label="Tủ tài liệu" className="folder-frame">
        <div className="folder-tabs">
          {tabs.map(
            ({ value, label, count, list: { isLoading, error, hasMore } }) => (
              <button
                key={value}
                type="button"
                aria-pressed={value === tab}
                onClick={() => onTabChange(value)}
                className="folder-tab"
              >
                {label}{" "}
                {!isLoading && error === null && toCount(count, hasMore)}
              </button>
            ),
          )}
        </div>
        {isReady && !isEmpty && (
          <div aria-hidden {...poke} className="folder-cat">
            <CatPeek />
          </div>
        )}
      </div>
      <div className="folder-panel library-panel">
        {list.isLoading && <Spinner label="Đang tải danh sách" />}
        {list.error !== null && !list.isLoading && (
          <LoadError error={list.error} onRetry={list.reload} />
        )}
        {tab === "contributed" ? (
          <ul>
            {contributions.items.map((contribution) => (
              <li key={contribution.document.id}>
                <ContributionRow
                  contribution={contribution}
                  onOpenFile={onOpenFile}
                  onDelete={onDelete}
                />
              </li>
            ))}
          </ul>
        ) : (
          <ul>
            {bookmarks.items.map(({ document, isSaved }) => (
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
        {isReady && <LoadMore list={list} label="Xem thêm" />}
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
        {isSample && isReady && !isEmpty && (
          <Text as="p" display="block" color="secondary" className="mt-4">
            Dữ liệu mẫu
          </Text>
        )}
      </div>
    </div>
  );
}

const doNothing = () => undefined;
const emptyList = {
  items: [],
  isLoading: false,
  error: null,
  hasMore: false,
  isLoadingMore: false,
  loadMore: async () => undefined,
  reload: doNothing,
};
/** Chỉ để giữ chỗ trong khung chờ, chữ bị che hết. */
const placeholders = ["a", "b", "c", "d"].map((id): Contribution => ({
  document: {
    id,
    title: "Tên một tài liệu đang tải về",
    type: "exam",
    format: "pdf",
    status: "pending",
    courseSlug: "",
    studyTerm: null,
    pageCount: null,
    sizeBytes: 0,
    uploadedAt: "2026-01-01T00:00:00Z",
    approvedAt: null,
    rejectedAt: null,
    rejectionReason: null,
  },
  daysUntilDeletion: null,
  isDisputed: false,
  disputeId: null,
}));

export function LibraryPanelFallback() {
  return (
    <LoadingCopy>
      <div className="library-grid">
        <LibraryFolder
          tab="contributed"
          contributions={{ ...emptyList, items: placeholders }}
          bookmarks={emptyList}
          isSample={false}
          onTabChange={doNothing}
          onOpenFile={doNothing}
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
    <RequireAccount fallback={<LibraryPanelFallback />}>
      {({ user }) => <LibraryContent {...props} user={user} />}
    </RequireAccount>
  );
}

function LibraryContent({
  sample,
  user,
}: LibraryPanelProps & Pick<AccountPageProps, "user">) {
  const tab = parseTab(useSearchParams().get("tab"));
  const folderRef = useRef<HTMLDivElement>(null);
  const showToast = useToast();
  const showError = useErrorToast();
  // Chỉ dựng ở trình duyệt, sau khi biết người xem là ai.
  const [currentTerm] = useState(() =>
    getRankingTerm(new Date().toISOString()),
  );
  const term = sample?.term ?? currentTerm;
  const library = useOwnLibrary(user.id, sample?.documents ?? noDocuments);
  const [deleting, setDeleting] = useState<ContributedDocument | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [opened, setOpened] = useState<ContributedDocument | null>(null);
  const [isFileOpen, setIsFileOpen] = useState(false);

  const confirmDelete = async () => {
    if (deleting === null || isDeleting) return;
    setIsDeleting(true);
    try {
      await library.remove(deleting.id);
    } catch (error) {
      showError(error);
      return;
    } finally {
      setIsDeleting(false);
    }
    flushSync(() => setIsDeleteOpen(false));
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
          contributions={library.contributions}
          bookmarks={library.bookmarks}
          isSample={sample !== null}
          onTabChange={(next) => {
            library.forgetRemoved();
            openTab(next);
          }}
          onOpenFile={(document) => {
            setOpened(document);
            setIsFileOpen(true);
          }}
          onDelete={(document) => {
            setDeleting(document);
            setIsDeleteOpen(true);
          }}
          onSavedChange={(id, value) =>
            void library.setIsSaved(id, value).catch(showError)
          }
        />
      </div>
      <OwnCard user={user} term={term} />
      <ConfirmDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title="Xóa tài liệu này?"
        confirmLabel="Xóa tài liệu"
        cancelLabel="Giữ lại"
        isConfirming={isDeleting}
        onConfirm={() => void confirmDelete()}
      >
        <Text as="p" wordBreak="break-word">
          {deleting !== null && getDeleteWarning(deleting)}
        </Text>
      </ConfirmDialog>
      <FileDialog
        document={opened === null ? null : { extension: null, ...opened }}
        isOpen={isFileOpen}
        onClose={() => setIsFileOpen(false)}
      />
    </div>
  );
}

function getDeleteWarning({ title, status }: ContributedDocument): string {
  const name = `“${stripSamplePrefix(title)}”`;
  return status === "published"
    ? `${name} sẽ biến mất với mọi người. Bạn mất hết điểm của tài liệu này và không khôi phục lại được.`
    : `${name} cùng tệp đã gửi sẽ bị xóa và không khôi phục lại được. Mọi điểm của tài liệu này cũng mất.`;
}

function OwnCard({
  user,
  term,
}: Pick<AccountPageProps, "user"> & { term: RankingTerm }) {
  const ranking = useOwnRanking(term);
  const { points, rank } =
    ranking.status === "ready"
      ? ranking.value
      : { points: undefined, rank: null };
  return (
    <div className="library-side">
      <LibraryCard {...user}>
        {ranking.status === "loading" && <Spinner label="Đang tải điểm" />}
        {ranking.status === "failed" && (
          <Text as="p" display="block" color="secondary" className="mt-4">
            Chưa tải được điểm.{" "}
            <Button
              variant="ghost"
              size="lg"
              label="Thử lại"
              onClick={ranking.retry}
            />
          </Text>
        )}
        {points === null && (
          <Text as="p" display="block" color="secondary" className="mt-4">
            {user.showOnLeaderboard
              ? "Tài khoản đang khóa nên chưa có điểm và hạng."
              : "Bật tên trên bảng xếp hạng trong Cài đặt để xem điểm."}
          </Text>
        )}
        {typeof points === "number" && (
          <>
            <p className="library-points">
              <span className="library-points-value">{points}</span> điểm
            </p>
            <Text as="p" display="block" color="secondary">
              {getRankingTermLabel(term)}
              {rank !== null && `, đang hạng ${rank}`}
            </Text>
          </>
        )}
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
