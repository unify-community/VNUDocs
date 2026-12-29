"use client";

import { useSearchParams } from "next/navigation";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Heading } from "@astryxdesign/core/Heading";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import {
  toCourseSearch,
  parseCourseFilters,
  type CourseFilters,
} from "@/lib/course-filters";
import { useState, useEffect, useRef, useCallback } from "react";
import { api } from "@/lib/client-api";
import { useLoaded } from "@/components/use-loaded";
import { LoadError } from "@/components/load-error";
import type { CoursePage, Section } from "@/lib/course-page";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";
import { writeSearch } from "@/lib/url-filters";
import { BookCover } from "./book-cover";
import { BookPile } from "./book-pile";
import { COURSE_RESULTS_ID, COURSE_SEARCH_ID } from "./element-ids";

interface CourseGroupsProps {
  initial: CoursePage;
  filters: CourseFilters;
  schools: School[];
  isSample: boolean;
}
type ListProps = Omit<CourseGroupsProps, "schools">;
function readPage(
  filters: CourseFilters,
  signal: AbortSignal,
  section?: Section,
  offset = 0,
) {
  const params = new URLSearchParams(toCourseSearch(filters));
  if (section) {
    params.set("section", section);
    params.set("offset", String(offset));
  }
  return api.getCatalog<CoursePage>("courses/browse?" + params, signal);
}

/** Nói lại đúng những gì đang lọc, ví dụ: khớp "abc" của UET. */
function describeFilters({ query = "", school }: CourseFilters) {
  return [
    query.trim() !== "" && `khớp "${query.trim()}"`,
    school &&
      (school === "VNU"
        ? "trong nhóm môn chung"
        : `của ${schoolLabels[school]}`),
  ]
    .filter(Boolean)
    .join(" ");
}

function More({
  remaining,
  load,
  busy,
}: {
  remaining: number;
  load: () => void;
  busy: boolean;
}) {
  return (
    <div className="show-more">
      <Button
        size="lg"
        label={busy ? "Đang tải…" : `Xem thêm (còn ${remaining} môn)`}
        className="px-6"
        isDisabled={busy}
        onClick={load}
      />
    </div>
  );
}

function clearFilters() {
  writeSearch("", "push");
  // Nút vừa bấm sẽ biến mất, nên đưa focus về ô lọc.
  document.getElementById(COURSE_SEARCH_ID)?.focus();
}

export function CourseGroupList({ initial, isSample, filters }: ListProps) {
  const [page, setPage] = useState(initial);
  const [error, setError] = useState<{
    reason: unknown;
    section: Section;
  } | null>(null);
  const [busy, setBusy] = useState<Section | null>(null);
  const controller = useRef<AbortController | null>(null);
  const coversRef = useRef<HTMLUListElement>(null);
  const pileRef = useRef<HTMLUListElement>(null);
  const focus = useRef<{ section: Section; index: number } | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const target = focus.current;
    if (!target) return;
    const ref = target.section === "pending" ? pileRef : coversRef;
    ref.current?.children[target.index]?.querySelector("a")?.focus();
    focus.current = null;
  }, [page]);
  async function more(section: Section) {
    if (controller.current) return;
    const request = new AbortController();
    controller.current = request;
    setBusy(section);
    setError(null);
    const index = page[section].length;
    try {
      const next = await readPage(filters, request.signal, section, index);
      if (request.signal.aborted) return;
      focus.current = { section, index };
      setPage({
        ...next,
        documented:
          section === "documented"
            ? [...page.documented, ...next.documented]
            : page.documented,
        pending:
          section === "pending"
            ? [...page.pending, ...next.pending]
            : page.pending,
      });
    } catch (reason) {
      if (!request.signal.aborted) setError({ reason, section });
    } finally {
      controller.current = null;
      if (!request.signal.aborted) setBusy(null);
    }
  }
  const { documented, pending, totalDocumented, totalPending } = page;
  if (documented.length + pending.length === 0) {
    return (
      <div className="course-group home-container">
        <EmptyState
          headingLevel={2}
          title={`Không có môn nào ${describeFilters(filters)}`}
          description="Thử tên ngắn hơn, mã môn, hoặc bỏ bớt điều kiện lọc."
          actions={
            <Button
              size="lg"
              label="Xóa bộ lọc"
              className="px-5"
              onClick={clearFilters}
            />
          }
          className="wrap-anywhere text-balance"
        />
      </div>
    );
  }
  return (
    <>
      {documented.length > 0 && (
        <section className="course-group">
          <div className="home-container">
            <Heading level={2} type="display-3">
              Đã có tài liệu
            </Heading>
            <Text as="p" display="block" className="mt-1">
              {totalDocumented} môn, xếp theo số tài liệu.
              {isSample && " Dữ liệu mẫu."}
            </Text>
            <ul ref={coversRef} className="book-covers">
              {documented.map(({ course, documentCount }) => (
                <li key={course.slug}>
                  <BookCover course={course} documentCount={documentCount} />
                </li>
              ))}
            </ul>
            {documented.length < totalDocumented && (
              <More
                remaining={totalDocumented - documented.length}
                busy={busy !== null}
                load={() => more("documented")}
              />
            )}
            {error?.section === "documented" && (
              <LoadError
                error={error.reason}
                onRetry={() => more("documented")}
              />
            )}
          </div>
        </section>
      )}
      {pending.length > 0 && (
        <section className="course-group">
          <div className="home-container">
            <Heading level={2} type="display-3">
              Chưa có tài liệu
            </Heading>
            <Text as="p" display="block" className="mt-1">
              {totalPending} môn đang chờ người góp đầu tiên.
            </Text>
            <BookPile courses={pending} listRef={pileRef} />
            {pending.length < totalPending && (
              <More
                remaining={totalPending - pending.length}
                busy={busy !== null}
                load={() => more("pending")}
              />
            )}
            {error?.section === "pending" && (
              <LoadError error={error.reason} onRetry={() => more("pending")} />
            )}
          </div>
        </section>
      )}
    </>
  );
}

function Results(props: ListProps) {
  const count = props.initial.totalDocumented + props.initial.totalPending;
  return (
    <>
      <VisuallyHidden>
        <span role="status">Đang hiện {count} môn học</span>
      </VisuallyHidden>
      <CourseGroupList {...props} />
    </>
  );
}
function Filtered({
  filters,
  isSample,
}: {
  filters: CourseFilters;
  isSample: boolean;
}) {
  const { school, query } = filters;
  const loaded = useLoaded(
    useCallback(
      async (signal: AbortSignal) => {
        if (query)
          await new Promise<void>((resolve) => setTimeout(resolve, 250));
        signal.throwIfAborted();
        return readPage({ school, query }, signal);
      },
      [school, query],
    ),
  );
  if (loaded.status === "loading")
    return (
      <section className="course-group home-container flex justify-center">
        <Spinner label="Đang tìm môn học…" />
      </section>
    );
  if (loaded.status === "failed")
    return <LoadError error={loaded.error} onRetry={loaded.retry} />;
  return (
    <Results filters={filters} initial={loaded.value} isSample={isSample} />
  );
}
export function CourseGroups({ schools, ...props }: CourseGroupsProps) {
  const filters = parseCourseFilters(useSearchParams(), schools);
  const key = toCourseSearch(filters);
  return (
    <div
      id={COURSE_RESULTS_ID}
      tabIndex={-1}
      role="group"
      aria-label="Danh sách môn học"
      className="outline-none"
    >
      {key === toCourseSearch(props.filters) ? (
        <Results key={key} {...props} />
      ) : (
        <Filtered key={key} filters={filters} isSample={props.isSample} />
      )}
    </div>
  );
}
