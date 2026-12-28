"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Plant } from "@/components/illustrations/plant";
import { Reveal } from "@/components/motion/reveal";
import { createScrollHint } from "@/components/scroll-hint";
import { getBookSpine } from "@/lib/book-spine";
import { pickCourses, type ShelfCourse } from "@/lib/course-picker";

const SHELF_SIZE = 14;
/** home.css làm mờ mép phải khi còn sách phía sau. */
const attachShelf = createScrollHint(
  ".shelf-scroll",
  ".shelf-books li:last-child",
);
const listeners = new Set<() => void>();
let seed: number | undefined;

const createSeed = () => Math.floor(Math.random() * 2 ** 32);
const getSeed = () => (seed ??= createSeed());
/** Trang dựng sẵn dùng chung một kệ; trình duyệt mới rút ngẫu nhiên. */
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

export function Bookshelf({ courses }: { courses: ShelfCourse[] }) {
  const currentSeed = useSyncExternalStore(subscribe, getSeed, getServerSeed);

  return (
    <section className="shelf-section">
      <div className="home-container">
        <Reveal className="home-header">
          <div>
            <Heading level={2} type="display-2">
              Rút một cuốn khỏi kệ
            </Heading>
            <Text as="p" display="block" type="large" className="mt-2.5">
              Mỗi gáy sách là một môn, xếp ngẫu nhiên.
            </Text>
          </div>
          <div className="home-actions">
            <Button
              variant="ghost"
              size="lg"
              label={`Xem cả ${courses.length} môn`}
              href="/courses"
              className="more-link h-auto min-h-12 px-3.5 sm:px-6"
            />
            <Button
              variant="primary"
              size="lg"
              label="Xếp kệ khác"
              onClick={shuffle}
              className="h-auto min-h-12 px-5 sm:px-6"
            />
          </div>
        </Reveal>

        <Reveal>
          {/* key để kệ mới bắt đầu từ cuốn đầu tiên và xếp lại từng cuốn. */}
          <div key={currentSeed} ref={attachShelf} className="shelf-frame">
            <div className="shelf-scroll">
              <div className="shelf">
                <ul className="shelf-books">
                  {pickCourses(courses, SHELF_SIZE, currentSeed).map(
                    ({ slug, name }, index) => {
                      const { tone, height, width } = getBookSpine(slug, name);
                      return (
                        <li
                          key={slug}
                          style={{ "--i": index } as CSSProperties}
                        >
                          <Link
                            href={`/courses/${slug}`}
                            className={`spine book-tone-${tone} spine-${width} spine-h${height}`}
                          >
                            <span>{name}</span>
                          </Link>
                        </li>
                      );
                    },
                  )}
                </ul>
                <Plant className="shelf-plant" />
                <div aria-hidden className="shelf-board" />
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
