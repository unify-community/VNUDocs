import type { ComponentType } from "react";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import {
  CoursesBanner,
  LeaderboardBanner,
} from "@/components/illustrations/banners";
import {
  CatPeek,
  CatSit,
  CatSleep,
  CatWalk,
} from "@/components/illustrations/cats";
import { SearchBanner } from "@/components/illustrations/search-banner";

const decorations: {
  name: string;
  use: string;
  Art: ComponentType<{ className?: string }>;
}[] = [
  { name: "Mèo ngủ", use: "Chân trang", Art: CatSleep },
  { name: "Mèo ngồi", use: "Trang 404, trang lỗi", Art: CatSit },
  { name: "Mèo ló đầu", use: "Môn trống, tủ trống", Art: CatPeek },
  { name: "Mèo tha giấy", use: "Tài liệu mới, gửi xong", Art: CatWalk },
  { name: "Chồng sách", use: "Đầu trang môn học", Art: CoursesBanner },
  { name: "Kính lúp", use: "Đầu trang tìm kiếm", Art: SearchBanner },
  { name: "Cúp", use: "Đầu trang bảng xếp hạng", Art: LeaderboardBanner },
];

/** Bộ hình trang trí, hình gốc trong docs/design/art/. */
export function DecorationSamples() {
  return (
    <Grid columns={{ minWidth: 220 }} gap={5}>
      {decorations.map(({ name, use, Art }) => (
        <Card key={name} padding={4}>
          <Art className="mx-auto block h-36 max-w-full" />
          <Text as="p" display="block" weight="medium" className="pt-3">
            {name}
          </Text>
          <Text as="p" display="block" color="secondary">
            {use}
          </Text>
        </Card>
      ))}
    </Grid>
  );
}
