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
import { EmptyShelf } from "@/components/empty-shelf";
import { Reveal } from "@/components/motion/reveal";
import { UploadButton } from "@/components/site/upload-button";
import { createSeed, pickCourses } from "@/lib/course-picker";
import { fillRing, getBookPose, MIN_RING_BOOKS, wrapOffset } from "@/lib/deck";
import { attachDeck, type Deck } from "./attach-deck";

const DECK_SIZE = 15;
let seed: number | undefined;

/** Mỗi lần vào web là một bộ mới, giữ nguyên khi chuyển trang rồi quay lại. */
const getSeed = () => (seed ??= createSeed());
/** Trang dựng sẵn dùng chung một bộ; trình duyệt mới rút ngẫu nhiên. */
const getServerSeed = () => 0;
const subscribe = () => () => {};

export interface DeckCourse extends BookCoverCourse {
  documentCount: number;
}

/**
 * Vòng sách: cuốn ở giữa quay mặt ra, các cuốn hai bên nghiêng đi. Đi mãi về một
 * phía thì gặp lại đúng bộ này, xem attach-deck.ts.
 */
function BookRing({ books }: { books: DeckCourse[] }) {
  const deckRef = useRef<Deck>(undefined);
  const slots = fillRing(books);
  const attach = (row: HTMLElement | null) => {
    if (row === null) return;
    const deck = attachDeck(row);
    deckRef.current = deck;
    return deck.detach;
  };

  return (
    <div className="deck">
      <ul ref={attach} className="deck-row deck-ring">
        {slots.map((course, index) => {
          // Bản lặp vẫn bấm được, chỉ ẩn với bàn phím và trình đọc màn hình.
          const isRepeat = index >= books.length;
          return (
            <li
              key={`${index}-${course.slug}`}
              aria-hidden={isRepeat}
              style={getBookPose(wrapOffset(index, slots.length), slots.length)}
            >
              <BookCover
                course={course}
                documentCount={course.documentCount}
                isRepeat={isRepeat}
              />
            </li>
          );
        })}
      </ul>
      <Button
        isIconOnly
        variant="ghost"
        size="lg"
        label="Cuốn trước"
        icon={<Icon icon="chevronLeft" size="md" color="inherit" />}
        onClick={() => deckRef.current?.move(-1)}
        className="deck-arrow deck-arrow-back"
      />
      <div aria-hidden className="deck-dots">
        {books.map(({ slug }) => (
          <span key={slug} />
        ))}
      </div>
      <Button
        isIconOnly
        variant="ghost"
        size="lg"
        label="Cuốn sau"
        icon={<Icon icon="chevronRight" size="md" color="inherit" />}
        onClick={() => deckRef.current?.move(1)}
        className="deck-arrow deck-arrow-next"
      />
    </div>
  );
}

/** Vài môn đã có tài liệu, mỗi lần vào web một bộ khác. */
export function CourseDeck({
  courses,
  totalCount,
}: {
  /** Chỉ gồm môn đã có tài liệu, máy chủ rút sẵn một phần nếu quá nhiều. */
  courses: DeckCourse[];
  totalCount: number;
}) {
  const currentSeed = useSyncExternalStore(subscribe, getSeed, getServerSeed);
  const books = pickCourses(courses, DECK_SIZE, currentSeed);
  const isEmpty = books.length === 0;

  return (
    <section className="deck-section">
      <div className="home-container">
        <Reveal className="home-header">
          <div>
            <Heading level={2} type="display-2">
              Hôm nay ôn môn nào?
            </Heading>
            {!isEmpty && (
              <Text as="p" display="block" type="large" className="mt-2.5">
                {books.length < MIN_RING_BOOKS
                  ? "Mở một cuốn để xem tài liệu của môn đó."
                  : "Kéo ngang rồi mở một cuốn. Môn nào ở đây cũng đã có tài liệu."}
              </Text>
            )}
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
        {isEmpty && (
          <div className="deck-empty">
            <EmptyShelf
              headingLevel={3}
              title="Chưa môn nào có tài liệu"
              description="Tài liệu đầu tiên được duyệt thì sách của môn đó hiện ở đây."
            >
              <UploadButton size="lg" className="h-12" />
            </EmptyShelf>
          </div>
        )}
      </div>
      {books.length >= MIN_RING_BOOKS && (
        // key để bộ vừa rút bắt đầu lại từ cuốn đầu tiên.
        <BookRing key={currentSeed} books={books} />
      )}
      {!isEmpty && books.length < MIN_RING_BOOKS && (
        <ul className="deck-row deck-still">
          {books.map((course) => (
            <li key={course.slug}>
              <BookCover course={course} documentCount={course.documentCount} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
