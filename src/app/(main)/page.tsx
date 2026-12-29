import { CourseDeck } from "@/components/home/course-deck";
import { Contributors } from "@/components/home/contributors";
import { DemandBoard } from "@/components/demand-board";
import { Hero } from "@/components/home/hero";
import { NoticeBoard } from "@/components/home/notice-board";
import {
  getDemand,
  getCourses,
  getCurrentRankingTerm,
  getDocuments,
  getLeaderboard,
  getPublishedDocumentCounts,
  isSampleData,
} from "@/lib/data";
import { mergeCommonCourses } from "@/lib/course-filters";
import { pickCourses } from "@/lib/course-picker";
import { getRankingRewards, getRankingTermLabel } from "@/lib/scoring";
import { createPageMetadata, siteDescription } from "@/lib/site";
import type { Course } from "@/lib/types";

export const metadata = createPageMetadata({
  title: { absolute: "VNUDocs, kho tài liệu học tập mở cho mọi người" },
  description: siteDescription,
  path: "/",
});

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

const NOTICE_COUNT = 3;
const CONTRIBUTOR_COUNT = 5;

/** Trình duyệt rút 15 môn trong số này, nên mỗi lần vào web là một bộ khác. */
const DECK_POOL_SIZE = 120;
/** Trang dựng sẵn nên phần này cố định; trình duyệt mới rút ngẫu nhiên. */
const DECK_POOL_SEED = 0;

/** Chỉ môn đã có tài liệu mới lên dãy sách ở trang chủ. */
const pickDeck = (courses: Course[], documentCounts: Record<string, number>) =>
  pickCourses(
    courses.filter(({ slug }) => (documentCounts[slug] ?? 0) > 0),
    DECK_POOL_SIZE,
    DECK_POOL_SEED,
  ).map(({ slug, code, name, aliases, school, scope }) => ({
    slug,
    code,
    name,
    aliases,
    school,
    scope,
    documentCount: documentCounts[slug] ?? 0,
  }));

export default async function HomePage() {
  const term = await getCurrentRankingTerm();
  const [allCourses, documentCounts, documents, entries, demand] =
    await Promise.all([
      getCourses(),
      getPublishedDocumentCounts(),
      getDocuments({ sort: "newest", limit: NOTICE_COUNT }),
      getLeaderboard({ term }),
      getDemand(),
    ]);
  const courses = mergeCommonCourses(allCourses);
  const termLabel = getRankingTermLabel(term);

  return (
    <>
      <Hero />
      <CourseDeck
        courses={pickDeck(courses, documentCounts)}
        totalCount={courses.length}
      />
      <NoticeBoard documents={documents} isSample={isSampleData} />
      <DemandBoard rows={demand} compact />
      <Contributors
        entries={entries.slice(0, CONTRIBUTOR_COUNT)}
        rewards={getRankingRewards(term)}
        caption={isSampleData ? `${termLabel}, dữ liệu mẫu` : termLabel}
      />
    </>
  );
}
