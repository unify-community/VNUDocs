import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DocumentCard } from "@/components/document-card";
import { Glass } from "@/components/glass/glass";
import { SearchForm } from "@/components/site/search-form";
import { SoftGradient } from "@/components/soft-gradient";
import { UserAvatar } from "@/components/user-avatar";
import {
  getCourses,
  getCurrentRankingTerm,
  getDocuments,
  getLeaderboard,
  getSchoolsWithCourses,
  getTopCourses,
  isSampleData,
} from "@/lib/data";
import { schoolLabels, semesterLabels } from "@/lib/labels";
import { getRankingTermLabel } from "@/lib/scoring";
import type { Semester } from "@/lib/types";

const TOP_CONTRIBUTORS = 5;
const linkClassName = "inline-flex min-h-11 items-center";
const semesters = Object.keys(semesterLabels) as Semester[];

export default async function HomePage() {
  return (
    <>
      <VStack
        as="section"
        gap={6}
        className="relative isolate px-4 pt-32 pb-16 md:px-8 md:pt-44 md:pb-28"
      >
        <SoftGradient layout="horizon" />
        <VStack gap={6} className="relative mx-auto w-full max-w-6xl">
          <VStack gap={3} className="max-w-3xl">
            <Heading level={1} type="display-1">
              Tài liệu học tập cho sinh viên VNU
            </Heading>
            <Text as="p" type="large">
              Ai cũng xem và tải được, không cần đăng nhập.
            </Text>
          </VStack>
          <SearchForm />
        </VStack>
      </VStack>

      <VStack className="px-4 py-14 md:px-8">
        <VStack gap={10} className="mx-auto w-full max-w-6xl">
          <BrowseCourses />
          <TopCourses />
          <NewDocuments />
        </VStack>
      </VStack>

      <Leaderboard />
    </>
  );
}

function HomeSection({
  title,
  link,
  children,
}: {
  title: string;
  link?: { label: string; href: string };
  children: ReactNode;
}) {
  return (
    <VStack as="section" gap={4}>
      <HStack hAlign="between" vAlign="center" gap={4} wrap="wrap">
        <Heading level={2}>{title}</Heading>
        {link && (
          <Link href={link.href} hasUnderline className={linkClassName}>
            {link.label}
          </Link>
        )}
      </HStack>
      {children}
    </VStack>
  );
}

async function BrowseCourses() {
  const [schools, counts] = await Promise.all([
    getSchoolsWithCourses(),
    Promise.all(
      semesters.map(async (semester) => ({
        semester,
        count: (await getCourses({ semester })).length,
      })),
    ),
  ]);

  return (
    <HomeSection
      title="Tìm theo học kỳ"
      link={{ label: "Tất cả môn học", href: "/courses" }}
    >
      <Grid columns={{ minWidth: 150, repeat: "fit" }} gap={4}>
        {counts.map(({ semester, count }) => (
          <ClickableCard
            key={semester}
            label={`${semesterLabels[semester]}, ${count} môn`}
            href={`/courses?hk=${semester}`}
            padding={5}
          >
            <VStack gap={1}>
              <Heading level={3}>{semesterLabels[semester]}</Heading>
              <Text color="secondary">{count} môn</Text>
            </VStack>
          </ClickableCard>
        ))}
      </Grid>
      {schools.length > 1 && (
        <HStack gap={4} wrap="wrap">
          {schools.map((school) => (
            <Link key={school} href={`/courses?truong=${school}`} hasUnderline>
              {schoolLabels[school]}
            </Link>
          ))}
        </HStack>
      )}
    </HomeSection>
  );
}

async function TopCourses() {
  const topCourses = await getTopCourses();
  return (
    <HomeSection title="Môn có nhiều tài liệu">
      {isSampleData && (
        <SampleNote>Số tài liệu đang tính từ dữ liệu mẫu.</SampleNote>
      )}
      <Card padding={2}>
        {topCourses.length === 0 ? (
          <EmptyState
            title="Chưa có tài liệu nào"
            description="Môn học sẽ hiện ở đây khi có tài liệu được duyệt."
          />
        ) : (
          <List hasDividers>
            {topCourses.map(({ course, documentCount }) => (
              <ListItem
                key={course.slug}
                href={`/courses/${course.slug}`}
                label={<Text wordBreak="break-word">{course.name}</Text>}
                description={course.code}
                endContent={
                  <Text className="shrink-0" hasTabularNumbers>
                    {documentCount} tài liệu
                  </Text>
                }
              />
            ))}
          </List>
        )}
      </Card>
    </HomeSection>
  );
}

async function NewDocuments() {
  const documents = await getDocuments({ sort: "newest", limit: 6 });
  return (
    <HomeSection title="Tài liệu mới">
      {documents.length === 0 ? (
        <EmptyState
          title="Chưa có tài liệu nào"
          description="Tài liệu sẽ hiện ở đây sau khi được duyệt."
        />
      ) : (
        <Grid columns={{ minWidth: 280 }} gap={4}>
          {documents.map((document) => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </Grid>
      )}
    </HomeSection>
  );
}

async function Leaderboard() {
  const term = await getCurrentRankingTerm();
  const entries = (await getLeaderboard({ term })).slice(0, TOP_CONTRIBUTORS);

  return (
    <VStack
      as="section"
      className="relative isolate px-4 py-14 md:px-8 md:py-20"
    >
      <SoftGradient layout="crest" />
      <Grid
        columns={{ minWidth: 300, repeat: "fit" }}
        gap={8}
        className="relative mx-auto w-full max-w-6xl"
      >
        <VStack gap={3} hAlign="start">
          <Heading level={2} type="display-2">
            Bảng xếp hạng
          </Heading>
          <Text as="p">{getRankingTermLabel(term)}</Text>
          {isSampleData && (
            <Text as="p">Người dùng và điểm là dữ liệu mẫu.</Text>
          )}
          <Link href="/leaderboard" hasUnderline className={linkClassName}>
            Xem tất cả
          </Link>
        </VStack>
        <Glass
          variant="frost"
          className="rounded-(--radius-container) p-2 md:p-4"
        >
          {entries.length === 0 ? (
            <EmptyState
              title="Kỳ này chưa có ai"
              description="Người đóng góp sẽ hiện ở đây khi có tài liệu được duyệt."
            />
          ) : (
            <List>
              {entries.map((entry) => (
                <ListItem
                  key={entry.userId}
                  startContent={
                    <HStack gap={4} vAlign="center">
                      <Text hasTabularNumbers className="w-4 text-center">
                        {entry.rank}
                      </Text>
                      <UserAvatar {...entry} size={48} isDecorative />
                    </HStack>
                  }
                  label={<Text wordBreak="break-word">{entry.nickname}</Text>}
                  description={<Text>{schoolLabels[entry.school]}</Text>}
                  endContent={
                    <Text
                      hasTabularNumbers
                      weight="medium"
                      className="shrink-0"
                    >
                      {entry.points} điểm
                    </Text>
                  }
                />
              ))}
            </List>
          )}
        </Glass>
      </Grid>
    </VStack>
  );
}

function SampleNote({ children }: { children: string }) {
  return (
    <Text as="p" color="secondary">
      {children}
    </Text>
  );
}
