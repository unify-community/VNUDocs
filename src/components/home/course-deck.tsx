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

const DECK_SIZE = 13;
const listeners = new Set<() => void>();
let seed: number | undefined;

const getSeed = () => (seed ??= createSeed());
/** Trang dựng sẵn dùng chung một bộ; trình duyệt mới rút ngẫu nhiên. */
const getServerSeed = () => 0;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function shuffle() {
  seed = createSeed();
  listeners.forEach((listener) => listener());
}

/** Bắt đầu ở cuốn chính giữa để hai bên đều còn sách. */
function startAtMiddle(row: HTMLElement | null) {
  row?.scrollTo({ left: (row.scrollWidth - row.clientWidth) / 2 });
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
  const deckRef = useRef<HTMLDivElement>(null);
  const move = (direction: 1 | -1) => {
    const row = deckRef.current?.querySelector<HTMLElement>(".deck-row");
    const book = row?.firstElementChild;
    if (row && book instanceof HTMLElement) {
      row.scrollBy({ left: direction * book.offsetWidth });
    }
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
        {/* key để bộ mới lại bắt đầu từ cuốn chính giữa. */}
        <ul key={currentSeed} ref={startAtMiddle} className="deck-row">
          {pickCourses(courses, DECK_SIZE, currentSeed).map((course) => (
            <li key={course.slug}>
              <BookCover course={course} documentCount={course.documentCount} />
            </li>
          ))}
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
            variant="primary"
            size="lg"
            label="Trộn bộ khác"
            onClick={shuffle}
            className="h-12 px-6"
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
