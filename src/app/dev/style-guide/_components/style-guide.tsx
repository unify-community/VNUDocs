import type { ReactNode } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { SchoolBadge } from "@/components/school-badge";
import {
  SoftGradient,
  type SoftGradientLayout,
} from "@/components/soft-gradient";
import { UserAvatar } from "@/components/user-avatar";
import {
  getCurrentRankingTerm,
  getDocuments,
  getLeaderboard,
} from "@/lib/data";
import { documentTypeLabels, schoolLabels } from "@/lib/labels";
import { getRankingTermLabel } from "@/lib/scoring";
import type { DocumentType, School } from "@/lib/types";
import { BookSamples } from "./book-samples";
import { ButtonSamples } from "./button-samples";
import { GlassSamples } from "./glass-samples";
import { HomeSamples } from "./home-samples";
import { DocumentBrowser } from "./document-browser";
import { LeaderboardTable } from "./leaderboard-table";

const colors = [
  { name: "Nền trang", token: "--color-background-body", className: "bg-body" },
  {
    name: "Thẻ, ô nhập",
    token: "--color-background-card",
    className: "bg-card",
  },
  {
    name: "Chữ chính, nút",
    token: "--color-accent",
    className: "bg-(--color-accent)",
  },
  {
    name: "Chữ phụ",
    token: "--color-text-secondary",
    className: "bg-(--color-text-secondary)",
  },
  {
    name: "Viền ô nhập",
    token: "--color-border-control",
    className: "bg-(--color-border-control)",
  },
  {
    name: "Xanh nhạt",
    token: "--color-background-blue",
    className: "bg-(--color-background-blue)",
  },
  {
    name: "Hồng đào",
    token: "--color-background-pink",
    className: "bg-(--color-background-pink)",
  },
  {
    name: "Tím nhạt",
    token: "--color-background-purple",
    className: "bg-(--color-background-purple)",
  },
  {
    name: "Xám nhạt",
    token: "--color-background-gray",
    className: "bg-(--color-background-gray)",
  },
  {
    name: "Tím nhấn, nút tìm",
    token: "--vnudocs-violet",
    className: "bg-(--vnudocs-violet)",
  },
  {
    name: "Nền bảng xếp hạng",
    token: "--vnudocs-plum",
    className: "bg-(--vnudocs-plum)",
  },
  {
    name: "Gáy sách, bục, xanh",
    token: "--vnudocs-sky",
    className: "bg-(--vnudocs-sky)",
  },
  {
    name: "Gáy sách, bục, vàng",
    token: "--vnudocs-butter",
    className: "bg-(--vnudocs-butter)",
  },
  {
    name: "Gáy sách, bục, hồng cam",
    token: "--vnudocs-coral",
    className: "bg-(--vnudocs-coral)",
  },
  {
    name: "Gáy sách, tím nhạt",
    token: "--vnudocs-lilac",
    className: "bg-(--vnudocs-lilac)",
  },
  {
    name: "Gáy sách, đỏ mận",
    token: "--vnudocs-mulberry",
    className: "bg-(--vnudocs-mulberry)",
  },
  {
    name: "Nền bảng tin",
    token: "--vnudocs-blush-deep",
    className: "bg-(--vnudocs-blush-deep)",
  },
];

const accents = "Ệ Ẵ Ỗ Ự ỷ";
const graveAccents = "nhiều kỳ Đề ờ ằ ầ ồ ừ ộ ế";
const displayTypes = ["display-1", "display-2", "display-3"] as const;
const headingLevels = [1, 2, 3, 4] as const;
const documentTypes = Object.keys(documentTypeLabels) as DocumentType[];
const schools = Object.keys(schoolLabels) as School[];
const avatarSizes = [32, 48, 96] as const;

const gradients: { layout: SoftGradientLayout; use: string }[] = [
  { layout: "horizon", use: "Trang chủ" },
  { layout: "band", use: "Đầu trang môn học" },
  { layout: "corner", use: "Đăng nhập" },
  { layout: "dusk", use: "Bảng xếp hạng" },
];

// Ảnh vẽ sẵn để thử trường hợp có avatar, không phải ảnh của ai.
const sampleAvatarUrl = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">' +
    '<rect width="256" height="256" fill="teal"/>' +
    '<circle cx="128" cy="128" r="64" fill="white"/></svg>',
)}`;

export async function StyleGuide() {
  const term = await getCurrentRankingTerm();
  const [documents, entries] = await Promise.all([
    getDocuments(),
    getLeaderboard({ term }),
  ]);

  return (
    <VStack
      as="main"
      gap={10}
      paddingBlock={10}
      className="mx-auto w-full max-w-6xl px-4 pb-28 md:px-8"
    >
      <VStack gap={2}>
        <Heading level={1} type="display-1">
          Bảng mẫu giao diện
        </Heading>
        <Text as="p" color="secondary">
          Trang nội bộ, chỉ mở khi phát triển. Tài liệu, người dùng và điểm bên
          dưới đều là dữ liệu mẫu.
        </Text>
      </VStack>

      <GuideSection title="Màu">
        <Grid columns={{ minWidth: 160 }} gap={4}>
          {colors.map(({ name, token, className }) => (
            <VStack key={token} gap={1}>
              <Center
                height={72}
                className={`rounded-(--radius-container) border border-border-strong ${className}`}
              >
                {null}
              </Center>
              <Text weight="medium">{name}</Text>
              <Text type="supporting" color="secondary" wordBreak="break-word">
                {token}
              </Text>
            </VStack>
          ))}
        </Grid>
      </GuideSection>

      <GuideSection title="Chữ">
        <Card padding={6}>
          <VStack gap={5}>
            <Heading level={3} type="display-2" weight="bold">
              {graveAccents} (700)
            </Heading>
            <Heading level={3} type="display-2">
              {graveAccents} (800)
            </Heading>
            {displayTypes.map((type) => (
              <Heading key={type} level={3} type={type}>
                {accents} trong tiêu đề hiển thị {type}, đủ dài để xuống dòng và
                thử dấu chồng {accents}
              </Heading>
            ))}
            {headingLevels.map((level) => (
              <Heading key={level} level={level} accessibilityLevel={3}>
                Tiêu đề cấp {level}: {accents}
              </Heading>
            ))}
            <Text as="p">
              Nội dung: {accents}. Tìm môn học bằng mã môn, tên đầy đủ hoặc tên
              viết tắt, có dấu hay không dấu đều được.
            </Text>
            <Text as="p" type="supporting" color="secondary">
              Chữ phụ: {accents}. Dùng cho chú thích và thời gian.
            </Text>
          </VStack>
        </Card>
      </GuideSection>

      <GuideSection title="Nút">
        <Card padding={6}>
          <ButtonSamples />
        </Card>
      </GuideSection>

      <GuideSection title="Tìm kiếm, bộ lọc và dòng tài liệu">
        <DocumentBrowser documents={documents} />
      </GuideSection>

      <GuideSection title="Nhãn loại tài liệu">
        <Card padding={6}>
          <HStack gap={3} wrap="wrap">
            {documentTypes.map((type) => (
              <DocumentTypeTag key={type} type={type} />
            ))}
          </HStack>
        </Card>
      </GuideSection>

      <GuideSection title="Avatar và logo trường">
        <Card padding={6}>
          <VStack gap={6}>
            {schools.map((school) => (
              <HStack key={school} gap={5} vAlign="center" wrap="wrap">
                {avatarSizes.map((size) => (
                  <UserAvatar
                    key={size}
                    userId={`mau-${school}`}
                    nickname={`${school.toLowerCase()}mau`}
                    avatarUrl={null}
                    school={school}
                    size={size}
                  />
                ))}
                <SchoolBadge school={school} size={48} isDecorative />
                <Text>{schoolLabels[school]}</Text>
              </HStack>
            ))}
            <HStack gap={5} vAlign="center" wrap="wrap">
              <UserAvatar
                userId="mau-anh"
                nickname="coanhmau"
                avatarUrl={sampleAvatarUrl}
                school="UET"
                size={96}
              />
              <Text>Có ảnh</Text>
              <UserAvatar
                userId="mau-anh-loi"
                nickname="Ảnh lỗi mẫu"
                avatarUrl="/dev/anh-khong-ton-tai.png"
                school="HUS"
                size={96}
              />
              <Text>Ảnh lỗi, tự về ký tự</Text>
            </HStack>
          </VStack>
        </Card>
      </GuideSection>

      <GuideSection title="Bảng xếp hạng">
        <VStack
          gap={6}
          className="on-dark relative isolate rounded-(--radius-container) md:p-8"
        >
          <SoftGradient layout="dusk" />
          <VStack gap={1} className="relative px-4 pt-5 md:p-0">
            <Heading level={3} type="display-2">
              Người đóng góp
            </Heading>
            <Text as="p">{getRankingTermLabel(term)}, dữ liệu mẫu</Text>
          </VStack>
          <Card padding={0} className="on-light relative">
            <LeaderboardTable entries={entries} />
          </Card>
        </VStack>
      </GuideSection>

      <GuideSection title="Hình minh họa, kệ sách, giấy dán và bục">
        <HomeSamples />
      </GuideSection>

      <GuideSection title="Bìa sách và chồng sách">
        <BookSamples />
      </GuideSection>

      <GuideSection title="Kính">
        <GlassSamples />
      </GuideSection>

      <GuideSection title="Nền gradient">
        <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
          {gradients.map(({ layout, use }) => (
            <VStack
              key={layout}
              vAlign="end"
              minHeight={320}
              padding={6}
              className={`relative isolate rounded-(--radius-container) ${layout === "dusk" ? "on-dark" : ""}`}
            >
              <SoftGradient layout={layout} />
              <Text as="p" type="display-3" className="relative">
                {use}
              </Text>
            </VStack>
          ))}
        </Grid>
      </GuideSection>
    </VStack>
  );
}

function GuideSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <VStack as="section" gap={4}>
      <Heading level={2}>{title}</Heading>
      {children}
    </VStack>
  );
}
