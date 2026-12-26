"use client";

import { useState } from "react";
import Link from "next/link";
import { Heading } from "@astryxdesign/core/Heading";
import { Link as TextLink } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Plant } from "@/components/illustrations/plant";
import { getBookSpine } from "@/lib/book-spine";
import { semesterLabels } from "@/lib/labels";
import type { Semester } from "@/lib/types";

export interface Shelf {
  semester: Semester;
  courses: { slug: string; name: string }[];
  total: number;
}

export function Bookshelf({
  shelves,
  initialSemester,
}: {
  shelves: Shelf[];
  initialSemester: Semester;
}) {
  const [semester, setSemester] = useState(initialSemester);
  const shelf = shelves.find((item) => item.semester === semester);

  return (
    <section className="shelf-section">
      <div className="home-container">
        <div className="home-header">
          <div>
            <Heading level={2} type="display-2">
              Rút một cuốn khỏi kệ
            </Heading>
            <Text as="p" display="block" type="large" className="mt-2.5">
              Mỗi gáy sách là một môn. Chọn học kỳ để đổi kệ.
            </Text>
          </div>
          <div role="group" aria-label="Chọn học kỳ" className="shelf-switch">
            {shelves.map((item) => (
              <button
                key={item.semester}
                type="button"
                aria-label={semesterLabels[item.semester]}
                aria-pressed={item.semester === semester}
                onClick={() => setSemester(item.semester)}
              >
                {item.semester}
              </button>
            ))}
          </div>
        </div>

        {shelf !== undefined && (
          <>
            {/* key để kệ mới luôn bắt đầu từ cuốn đầu tiên. */}
            <div key={semester} className="shelf-scroll">
              <div className="shelf">
                <ul className="shelf-books">
                  {shelf.courses.map(({ slug, name }) => {
                    const { tone, height, width } = getBookSpine(slug, name);
                    return (
                      <li key={slug}>
                        <Link
                          href={`/courses/${slug}`}
                          className={`spine spine-${tone} spine-${width} spine-h${height}`}
                        >
                          <span>{name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <Plant className="shelf-plant" />
                <div aria-hidden className="shelf-board" />
              </div>
            </div>
            <TextLink
              href={`/courses?hk=${semester}`}
              type="inherit"
              color="inherit"
              hasUnderline
              className="home-link mt-1.5"
            >
              Xem cả {shelf.total} môn của {semester}
            </TextLink>
          </>
        )}
      </div>
    </section>
  );
}
