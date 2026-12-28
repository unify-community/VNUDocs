"use client";

import { useRef, useSyncExternalStore } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Icon } from "@astryxdesign/core/Icon";
import { Text } from "@astryxdesign/core/Text";
import {
  BookCover,
  type BookCoverCourse,
} from "@/components/courses/book-cover";
import { Reveal } from "@/components/motion/reveal";
import { createSeed, pickCourses } from "@/lib/course-picker";

const DECK_SIZE = 12;
/** Bộ sách lặp lại chừng này lần; người xem luôn được đưa về lần ở giữa. */
const COPIES = 5;
/** Hai lần bấm cách nhau ít hơn chừng này thì coi là bấm liền tay. */
const CHAIN_MS = 350;
const MIDDLE = (COPIES - 1) / 2;
let seed: number | undefined;

/** Mỗi lần vào web là một bộ mới, giữ nguyên khi chuyển trang rồi quay lại. */
const getSeed = () => (seed ??= createSeed());
/** Trang dựng sẵn dùng chung một bộ; trình duyệt mới rút ngẫu nhiên. */
const getServerSeed = () => 0;
const subscribe = () => () => {};

/**
 * Ref callback: dãy sách lướt mãi không hết. Dừng lướt thì nhảy đúng một hay vài
 * bộ về bộ ở giữa; hai chỗ giống hệt nhau nên không thấy gì thay đổi.
 */
function attachLoop(row: HTMLElement | null) {
  if (row === null) return;
  const getSetWidth = () => {
    const [first] = row.children;
    const second = row.children[row.children.length / COPIES];
    return first instanceof HTMLElement && second instanceof HTMLElement
      ? second.offsetLeft - first.offsetLeft
      : 0;
  };
  const jump = (left: number) => row.scrollTo({ left, behavior: "instant" });
  const recenter = () => {
    const width = getSetWidth();
    if (width === 0) return;
    const sets = Math.floor(row.scrollLeft / width) - MIDDLE;
    if (sets !== 0) jump(row.scrollLeft - sets * width);
  };
  let timer = 0;
  // Safari cũ chưa có scrollend, nên coi như dừng khi im một lúc.
  const handleScroll = () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(recenter, 160);
  };
  const hasScrollEnd = "onscrollend" in window;
  const event = hasScrollEnd ? "scrollend" : "scroll";
  const listener = hasScrollEnd ? recenter : handleScroll;

  jump(getSetWidth() * (MIDDLE + 0.5));
  row.addEventListener(event, listener, { passive: true });
  return () => {
    window.clearTimeout(timer);
    row.removeEventListener(event, listener);
  };
}

export interface DeckCourse extends BookCoverCourse {
  documentCount: number;
}

/**
 * Dãy bìa sách lướt ngang: cuốn ở giữa quay mặt ra, các cuốn hai bên nghiêng đi.
 * Độ nghiêng chạy theo thanh cuộn bằng CSS, xem `.deck-row` trong deck.css.
 */
export function CourseDeck({
  courses,
  totalCount,
}: {
  /** Đã rút sẵn vài chục môn ở máy chủ. */
  courses: DeckCourse[];
  totalCount: number;
}) {
  const currentSeed = useSyncExternalStore(subscribe, getSeed, getServerSeed);
  const books = pickCourses(courses, DECK_SIZE, currentSeed);
  const deckRef = useRef<HTMLDivElement>(null);
  const lastMove = useRef({ goal: 0, time: -Infinity });
  const move = (direction: 1 | -1) => {
    const row = deckRef.current?.querySelector<HTMLElement>(".deck-row");
    const book = row?.firstElementChild;
    if (!row || !(book instanceof HTMLElement)) return;
    // Bấm liền tay thì cộng dồn từ đích của lần trước, không từ chỗ đang trượt.
    const now = performance.now();
    const { goal, time } = lastMove.current;
    const from = now - time < CHAIN_MS ? goal : row.scrollLeft;
    const left =
      (Math.round(from / book.offsetWidth) + direction) * book.offsetWidth;
    lastMove.current = { goal: left, time: now };
    row.scrollTo({ left });
  };

  return (
    <section className="deck-section">
      <div className="home-container">
        <Reveal className="home-header">
          <div>
            <Heading level={2} type="display-2">
              Hôm nay ôn môn nào?
            </Heading>
            <Text as="p" display="block" type="large" className="mt-2.5">
              Lướt ngang rồi mở một cuốn. Mỗi cuốn là một môn.
            </Text>
          </div>
          <div className="home-actions">
            <Button
              variant="ghost"
              size="lg"
              label={`Xem cả ${totalCount} môn`}
              href="/courses"
              className="more-link h-auto min-h-12 px-3.5 sm:px-6"
            />
          </div>
        </Reveal>
      </div>
      <div ref={deckRef} className="deck">
        {/* key để bộ vừa rút lại bắt đầu từ bộ ở giữa. */}
        <ul key={currentSeed} ref={attachLoop} className="deck-row">
          {Array.from({ length: COPIES }, (_, copy) =>
            books.map((course) => (
              // Bộ lặp vẫn bấm được, chỉ ẩn với bàn phím và trình đọc màn hình.
              <li key={`${copy}-${course.slug}`} aria-hidden={copy !== MIDDLE}>
                <BookCover
                  course={course}
                  documentCount={course.documentCount}
                  isRepeat={copy !== MIDDLE}
                />
              </li>
            )),
          )}
        </ul>
        <div className="deck-controls">
          <Button
            isIconOnly
            variant="ghost"
            size="lg"
            label="Cuốn trước"
            icon={<Icon icon="chevronLeft" size="md" color="inherit" />}
            onClick={() => move(-1)}
            className="more-link size-12"
          />
          <Button
            isIconOnly
            variant="ghost"
            size="lg"
            label="Cuốn sau"
            icon={<Icon icon="chevronRight" size="md" color="inherit" />}
            onClick={() => move(1)}
            className="more-link size-12"
          />
        </div>
      </div>
    </section>
  );
}
