import { Bookshelf } from "@/components/home/bookshelf";
import { Contributors } from "@/components/home/contributors";
import { Hero } from "@/components/home/hero";
import { NoticeBoard } from "@/components/home/notice-board";
import {
  getCourses,
  getCurrentRankingTerm,
  getDocuments,
  getLeaderboard,
  isSampleData,
} from "@/lib/data";
import { getRankingTermLabel } from "@/lib/scoring";
import { createPageMetadata, siteDescription } from "@/lib/site";

export const metadata = createPageMetadata({
  title: { absolute: "VNUDocs, kho tài liệu học tập mở cho mọi người" },
  description: siteDescription,
  path: "/",
});

// Dữ liệu đọc lúc mở trang, nên không có khung dựng sẵn.
export const instant = false;

const NOTICE_COUNT = 3;
const CONTRIBUTOR_COUNT = 5;

export default async function HomePage() {
  const term = await getCurrentRankingTerm();
  const [courses, documents, entries] = await Promise.all([
    getCourses(),
    getDocuments({ sort: "newest", limit: NOTICE_COUNT }),
    getLeaderboard({ term }),
  ]);
  const termLabel = getRankingTermLabel(term);

  return (
    <>
      <Hero />
      <Bookshelf courses={courses.map(({ slug, name }) => ({ slug, name }))} />
      <NoticeBoard documents={documents} isSample={isSampleData} />
      <Contributors
        entries={entries.slice(0, CONTRIBUTOR_COUNT)}
        caption={isSampleData ? `${termLabel}, dữ liệu mẫu` : termLabel}
      />
    </>
  );
}
