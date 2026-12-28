import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CourseDeck } from "@/components/home/course-deck";
import { Podium } from "@/components/leaderboard/podium";
import { Notice } from "@/components/home/notice-board";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import { SoftGradient } from "@/components/soft-gradient";
import { getCourses, getDocuments } from "@/lib/data/sample";
import type { IllustrationName } from "@/lib/document-illustration";
import { getRankingRewards, type LeaderboardEntry } from "@/lib/scoring";

const illustrations: { name: IllustrationName; use: string }[] = [
  { name: "ai", use: "Môn trí tuệ nhân tạo" },
  { name: "statistics", use: "Môn xác suất, thống kê" },
  { name: "philosophy", use: "Môn triết học, luật" },
  { name: "language", use: "Môn ngoại ngữ" },
  { name: "physics", use: "Môn vật lý" },
  { name: "operating-system", use: "Môn hệ điều hành" },
  { name: "mechanics", use: "Môn cơ khí, tự động" },
  { name: "electronics", use: "Môn điện tử" },
  { name: "database", use: "Môn cơ sở dữ liệu" },
  { name: "network", use: "Môn mạng máy tính" },
  { name: "calculus", use: "Môn giải tích" },
  { name: "tree", use: "Môn cấu trúc dữ liệu, giải thuật" },
  { name: "exam", use: "Đề thi" },
  { name: "slide", use: "Slide PDF" },
  { name: "lab", use: "Lab/Code" },
  { name: "note", use: "Ghi chú" },
];

const toEntries = (points: number[]): LeaderboardEntry[] =>
  points.map((value) => ({
    rank: points.indexOf(value) + 1,
    userId: `mau-buc-${value}`,
    nickname: "bucmau",
    avatarUrl: null,
    school: "UET",
    points: value,
  }));

const podiums = [
  { name: "Ba hạng khác nhau", entries: toEntries([30, 20, 10]) },
  {
    name: "Hai người đồng hạng nhì",
    entries: toEntries([30, 20, 20]).map((entry, index) => ({
      ...entry,
      userId: `mau-dong-hang-${index}`,
    })),
  },
  { name: "Mới có hai người", entries: toEntries([12, 10]) },
  { name: "Mới có một người", entries: toEntries([10]) },
];

export async function HomeSamples() {
  const [courses, documents] = await Promise.all([
    getCourses(),
    getDocuments({ limit: 3 }),
  ]);
  return (
    <VStack gap={8}>
      <Grid columns={{ minWidth: 220 }} gap={5}>
        {illustrations.map(({ name, use }) => (
          <Card key={name} padding={3}>
            <DocumentIllustration name={name} className="block w-full" />
            <Text as="p" display="block" className="pt-3">
              {use}
            </Text>
          </Card>
        ))}
      </Grid>
      <CourseDeck
        courses={courses.map((course) => ({ ...course, documentCount: 0 }))}
        totalCount={courses.length}
      />
      <VStack className="notice-grid">
        {documents.map((document) => (
          <Notice key={document.id} document={document} />
        ))}
      </VStack>
      <Grid columns={{ minWidth: 300, max: 2 }} gap={6}>
        {podiums.map(({ name, entries }) => (
          <VStack
            key={name}
            padding={6}
            vAlign="between"
            className="on-dark relative isolate rounded-(--radius-container)"
          >
            <SoftGradient layout="dusk" />
            <Heading level={3}>{name}</Heading>
            <Podium
              rewards={getRankingRewards({ year: 2027, half: 1 })}
              entries={entries}
            />
          </VStack>
        ))}
      </Grid>
    </VStack>
  );
}
