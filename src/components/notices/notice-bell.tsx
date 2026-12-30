import { IconButton } from "@astryxdesign/core/IconButton";
import type { NoticeCenter } from "./use-notice-center";

/** Số lớn làm huy hiệu phình ra, nên từ 10 trở lên chỉ ghi "9+". */
export const toCountLabel = (count: number) =>
  count > 9 ? "9+" : String(count);

const BellGlyph = () => (
  <svg viewBox="0 0 24 24" className="bell-glyph">
    <path className="bell-clapper" d="M9.4 19.2a2.7 2.7 0 0 0 5.2 0Z" />
    <g className="bell-body">
      <path d="M12 2.6a1.4 1.4 0 0 1 1.4 1.5c2.7.6 4.5 2.9 4.5 5.7v2.6c0 .9.3 1.7.8 2.4l.7 1c.7 1 0 2.4-1.2 2.4H5.8c-1.2 0-1.9-1.4-1.2-2.4l.7-1c.5-.7.8-1.5.8-2.4V9.8c0-2.8 1.8-5.1 4.5-5.7A1.4 1.4 0 0 1 12 2.6Z" />
      <path className="bell-shine" d="M9 10c0-1.5.8-2.7 2.1-3.1" />
    </g>
  </svg>
);

/** Bấm vào thì chuông lắc một lần, số chưa đọc nảy nhẹ mỗi khi đổi. */
export function NoticeBell({
  center: { unread, board, open },
}: {
  center: NoticeCenter;
}) {
  return (
    <IconButton
      variant="ghost"
      size="lg"
      label={unread > 0 ? `Thông báo, ${unread} tin chưa đọc` : "Thông báo"}
      icon={
        <span
          key={board.attempt}
          aria-hidden
          data-rung={board.attempt > 0 || undefined}
          className="bell"
        >
          <BellGlyph />
          {unread > 0 && (
            <span key={unread} className="notice-count bell-count">
              {toCountLabel(unread)}
            </span>
          )}
        </span>
      }
      aria-haspopup="dialog"
      onClick={open}
      className="notice-bell size-11"
    />
  );
}
