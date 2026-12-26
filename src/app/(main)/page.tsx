import { Bookshelf } from "@/components/home/bookshelf";
import { Contributors } from "@/components/home/contributors";
import { Hero } from "@/components/home/hero";
import { NoticeBoard } from "@/components/home/notice-board";
import {
  getCourseShelf,
  getCurrentRankingTerm,
  getDocuments,
  getLeaderboard,
  isSampleData,
} from "@/lib/data";
import { semesterLabels } from "@/lib/labels";
import { getRankingTermLabel } from "@/lib/scoring";
import type { Semester } from "@/lib/types";

const SHELF_SIZE = 14;
const NOTICE_COUNT = 3;
const CONTRIBUTOR_COUNT = 5;
const semesters = Object.keys(semesterLabels) as Semester[];

export default async function HomePage() {
  const term = await getCurrentRankingTerm();
  const [shelves, documents, entries] = await Promise.all([
    Promise.all(
      semesters.map(async (semester) => {
        const { courses, total } = await getCourseShelf(semester, SHELF_SIZE);
        return {
          semester,
          courses: courses.map(({ slug, name }) => ({ slug, name })),
          total,
        };
      }),
    ),
    getDocuments({ sort: "newest", limit: NOTICE_COUNT }),
    getLeaderboard({ term }),
  ]);
  const termLabel = getRankingTermLabel(term);

  return (
    <>
      <Hero />
      <Bookshelf shelves={shelves} initialSemester="HK2" />
      <NoticeBoard documents={documents} isSample={isSampleData} />
      <Contributors
        entries={entries.slice(0, CONTRIBUTOR_COUNT)}
        caption={isSampleData ? `${termLabel}, dữ liệu mẫu` : termLabel}
      />
    </>
  );
}
