import { CourseDeck } from "@/components/home/course-deck";
import { Contributors } from "@/components/home/contributors";
import { Hero } from "@/components/home/hero";
import { NoticeBoard } from "@/components/home/notice-board";
import {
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

/** Danh mục có hàng nghìn môn, chỉ gửi vài chục môn xuống trình duyệt. */
const DECK_POOL_SIZE = 60;
/** Trang dựng sẵn nên phần này cố định; trình duyệt mới rút ngẫu nhiên. */
const DECK_POOL_SEED = 0;

function pickDeck(courses: Course[], documentCounts: Record<string, number>) {
  const documented = courses.filter(({ slug }) => documentCounts[slug]);
  // Một nửa là môn đã có tài liệu, nếu đủ.
  const picked = pickCourses(documented, DECK_POOL_SIZE / 2, DECK_POOL_SEED);
  const others = courses.filter(({ slug }) => !documentCounts[slug]);
  return [
    ...picked,
    ...pickCourses(others, DECK_POOL_SIZE - picked.length, DECK_POOL_SEED),
  ].map(({ slug, code, name, aliases, school, scope }) => ({
    slug,
    code,
    name,
    aliases,
    school,
    scope,
    documentCount: documentCounts[slug] ?? 0,
  }));
}

export default async function HomePage() {
  const term = await getCurrentRankingTerm();
  const [allCourses, documentCounts, documents, entries] = await Promise.all([
    getCourses(),
    getPublishedDocumentCounts(),
    getDocuments({ sort: "newest", limit: NOTICE_COUNT }),
    getLeaderboard({ term }),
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
      <Contributors
        entries={entries.slice(0, CONTRIBUTOR_COUNT)}
        rewards={getRankingRewards(term)}
        caption={isSampleData ? `${termLabel}, dữ liệu mẫu` : termLabel}
      />
    </>
  );
}
