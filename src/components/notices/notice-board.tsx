"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { EmptyShelf } from "@/components/empty-shelf";
import { LoadError } from "@/components/load-error";
import { LoginLink } from "@/components/site/login-invite";
import type { Loaded } from "@/components/use-loaded";
import { getActionDetour } from "@/lib/account-access";
import { formatDate } from "@/lib/format";
import { markAnnouncementSeen } from "@/lib/seen-announcements";
import { isMockMode } from "@/lib/session/mock-mode";
import { useSession } from "@/lib/session/session-provider";
import {
  NoticeDetail,
  toAccountView,
  toAnnouncementView,
  type NoticeView,
} from "./notice-detail";
import { toCountLabel } from "./notice-bell";
import type { NoticeCenter, NoticeTab } from "./use-notice-center";
import { useIsWide } from "./use-is-wide";
import { useSwipe } from "./use-swipe";

const tabs: { id: NoticeTab; label: string }[] = [
  { id: "site", label: "Từ VNUDocs" },
  { id: "account", label: "Của bạn" },
];
const toTabId = (tab: NoticeTab) => `notice-tab-${tab}`;
const PANEL_ID = "notice-panel";

function Tabs({
  value,
  unread,
  onChange,
}: {
  value: NoticeTab;
  unread: Record<NoticeTab, number>;
  onChange: (tab: NoticeTab) => void;
}) {
  const move = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = value === "site" ? "account" : "site";
    onChange(next);
    document.getElementById(toTabId(next))?.focus();
  };
  return (
    <div
      role="tablist"
      aria-label="Loại thông báo"
      data-value={value}
      onKeyDown={move}
      className="notice-tabs"
    >
      {tabs.map(({ id, label }) => (
        <button
          key={id}
          id={toTabId(id)}
          type="button"
          role="tab"
          aria-selected={value === id}
          aria-controls={PANEL_ID}
          tabIndex={value === id ? 0 : -1}
          onClick={() => onChange(id)}
          className="notice-tab"
        >
          {label}
          {unread[id] > 0 && (
            <span className="notice-count">
              <VisuallyHidden>, </VisuallyHidden>
              {toCountLabel(unread[id])}
              <VisuallyHidden> tin chưa đọc</VisuallyHidden>
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

interface ListedNotice extends NoticeView {
  isNew: boolean;
  isPinned: boolean;
}

/** Rộng thì hai cột cạnh nhau, hẹp thì danh sách trước rồi mới tới nội dung. */
function Reader({
  items,
  onRead,
  onFollow,
}: {
  items: ListedNotice[];
  onRead?: (id: string) => void;
  onFollow: () => void;
}) {
  const isWide = useIsWide();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [hasReturned, setHasReturned] = useState(false);
  const backRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const picked = items.findIndex(({ id }) => id === pickedId);
  const active = picked === -1 && isWide ? 0 : picked;
  const current = items[active];
  const currentId = current?.id;

  useEffect(() => {
    if (currentId !== undefined) onRead?.(currentId);
  }, [currentId, onRead]);

  const pick = (id: string) => {
    flushSync(() => setPickedId(id));
    backRef.current?.focus();
  };
  const goBack = () => {
    flushSync(() => {
      setPickedId(null);
      setHasReturned(true);
    });
    listRef.current?.querySelectorAll("button")[active]?.focus();
  };

  return (
    <div className="notice-reader">
      {(isWide || current === undefined) && (
        <ul
          ref={listRef}
          data-returned={hasReturned || undefined}
          style={{ "--active": active } as CSSProperties}
          className="notice-list"
        >
          {items.map((item, index) => (
            <li key={item.id} style={{ "--i": index } as CSSProperties}>
              <button
                type="button"
                aria-current={item.id === currentId ? "true" : undefined}
                onClick={() => pick(item.id)}
                className="notice-item"
              >
                <span className="notice-item-title">{item.title}</span>
                <span className="notice-item-meta">
                  {item.isPinned ? "Ghim" : item.label}
                  <time dateTime={item.date}>{formatDate(item.date)}</time>
                </span>
                {item.isNew && (
                  <span className="notice-dot">
                    <VisuallyHidden>, chưa đọc</VisuallyHidden>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
      {current !== undefined && (
        <section
          key={current.id}
          aria-label="Nội dung thông báo"
          className="notice-pane"
        >
          {!isWide && (
            <Button
              ref={backRef}
              variant="ghost"
              size="lg"
              label="Danh sách"
              icon={<Icon icon="chevronLeft" />}
              onClick={goBack}
              className="notice-back"
            />
          )}
          <NoticeDetail view={current} onFollow={onFollow} />
        </section>
      )}
    </div>
  );
}

function Shown<T>({
  source,
  children,
}: {
  source: Loaded<T>;
  children: (value: T) => ReactNode;
}) {
  if (source.status === "ready") return children(source.value);
  return source.status === "failed" ? (
    <div className="notice-message">
      <LoadError error={source.error} onRetry={source.retry} />
    </div>
  ) : (
    <div className="notice-reader">
      <VisuallyHidden role="status">Đang tải thông báo</VisuallyHidden>
      <div aria-hidden className="notice-waiting">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

function SiteNotices({ center }: { center: NoticeCenter }) {
  return (
    <Shown source={center.site}>
      {(items) =>
        items.length === 0 ? (
          <EmptyShelf
            headingLevel={3}
            title="Chưa có thông báo nào"
            description="Tin mới của VNUDocs sẽ nằm ở đây."
            className="notice-message"
          />
        ) : (
          <Reader
            items={items.map((item) => ({
              ...toAnnouncementView(item),
              isNew: !center.seenIds.includes(item.id),
              isPinned: item.isPinned,
            }))}
            onRead={markAnnouncementSeen}
            onFollow={center.close}
          />
        )
      }
    </Shown>
  );
}

function AccountNoticeList({ center }: { center: NoticeCenter }) {
  const [openedIds, setOpenedIds] = useState<readonly string[]>([]);
  // Danh sách vừa hiện ra là đã thấy, chấm trên chuông tắt theo.
  const { seeAccount, unreadAccount } = center;
  const seeRef = useRef(seeAccount);
  useEffect(() => {
    seeRef.current = seeAccount;
  });
  useEffect(() => {
    if (unreadAccount > 0) seeRef.current();
  }, [unreadAccount]);
  const [open] = useState(
    () => (id: string) =>
      setOpenedIds((ids) => (ids.includes(id) ? ids : [...ids, id])),
  );
  return (
    <Shown source={center.account}>
      {({ items }) =>
        items.length === 0 ? (
          <EmptyShelf
            headingLevel={3}
            title="Bạn chưa có thông báo nào"
            description="Kết quả duyệt bài, lượt upvote và thứ hạng của bạn sẽ nằm ở đây."
            className="notice-message"
          />
        ) : (
          <Reader
            items={items.map((item) => ({
              ...toAccountView(item),
              isNew:
                center.isNewForAccount(item.at) && !openedIds.includes(item.id),
              isPinned: false,
            }))}
            onRead={open}
            onFollow={center.close}
          />
        )
      }
    </Shown>
  );
}

function AccountNotices({ center }: { center: NoticeCenter }) {
  const session = useSession();
  const pathname = usePathname();
  if (center.readerId !== null) return <AccountNoticeList center={center} />;
  if (session.hasFailed)
    return (
      <EmptyShelf
        headingLevel={3}
        title="Chưa tải được tài khoản"
        description="Kiểm tra mạng rồi thử lại."
        className="notice-message"
      >
        <Button size="lg" label="Thử lại" onClick={session.retry} />
      </EmptyShelf>
    );
  const detour =
    session.user === null
      ? undefined
      : getActionDetour(
          { status: "active", setupStep: session.setupStep },
          pathname,
        );
  if (detour !== undefined)
    return (
      <EmptyShelf
        headingLevel={3}
        title="Còn một bước nữa"
        description="Hoàn tất hồ sơ để nhận thông báo của tài khoản."
        className="notice-message"
      >
        <Button
          variant="primary"
          size="lg"
          label="Hoàn tất hồ sơ"
          href={detour}
          onClick={center.close}
        />
      </EmptyShelf>
    );
  return (
    <EmptyShelf
      headingLevel={3}
      title="Đăng nhập để xem thông báo của bạn"
      description="Bao nhiêu người upvote bài của bạn, bài đã duyệt chưa và thứ hạng trên bảng."
      className="notice-message"
    >
      <LoginLink onClick={center.close} />
    </EmptyShelf>
  );
}

/** Bảng thông báo hai mục, mở từ chuông trên navbar. */
export function NoticeBoard({ center }: { center: NoticeCenter }) {
  const { board, close, selectTab } = center;
  const frameRef = useRef<HTMLDivElement>(null);
  // Đang đọc một tin thì vuốt sang phải là về danh sách, còn lại là đổi mục.
  const swipe = useSwipe((direction) => {
    const back =
      frameRef.current?.querySelector<HTMLButtonElement>(".notice-back");
    if (back) {
      if (direction === "right") back.click();
      return;
    }
    const next = direction === "left" ? "account" : "site";
    if (next !== board.tab) selectTab(next);
  });
  // Nội dung còn đó lúc bảng đóng dần, nên video phải tự dừng.
  useEffect(() => {
    if (board.isOpen) return;
    frameRef.current
      ?.querySelectorAll("video")
      .forEach((video) => video.pause());
  }, [board.isOpen]);
  return (
    <Dialog
      isOpen={board.isOpen}
      onOpenChange={(isOpen) => {
        if (!isOpen) close();
      }}
      width="62rem"
      maxHeight="var(--card-height)"
      padding={0}
      className="glass glass-dense floating-card notice-board"
    >
      <div ref={frameRef} className="notice-layout">
        <div className="notice-top">
          <DialogHeader
            title="Thông báo"
            endContent={
              isMockMode && <span className="notice-sample">Dữ liệu mẫu</span>
            }
            onOpenChange={close}
          />
          <Tabs
            value={board.tab}
            unread={{
              site: center.unreadSite,
              account: center.unreadAccount,
            }}
            onChange={selectTab}
          />
        </div>
        {board.attempt > 0 && (
          <div
            key={`${board.attempt}-${board.tab}`}
            id={PANEL_ID}
            role="tabpanel"
            aria-labelledby={toTabId(board.tab)}
            data-from={board.hasSwitched ? board.tab : undefined}
            className="notice-panel"
            {...swipe}
          >
            {board.tab === "site" ? (
              <SiteNotices center={center} />
            ) : (
              <AccountNotices center={center} />
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
