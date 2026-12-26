import { Center } from "@astryxdesign/core/Center";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Glass, type GlassProps } from "@/components/glass/glass";
import { SoftGradient } from "@/components/soft-gradient";

const lenses: {
  name: string;
  note: string;
  props: Pick<GlassProps, "isDense" | "hasRefraction">;
}[] = [
  { name: "Kính navbar", note: "Bẻ cong trên nhân Chromium", props: {} },
  {
    name: "Kính mờ dự phòng",
    note: "Safari, Firefox và iOS",
    props: { hasRefraction: false },
  },
  {
    name: "Kính nhiều chữ",
    note: "Menu, hộp thoại, tìm nhanh",
    props: { isDense: true },
  },
];

const paragraphs = ["mot", "hai", "ba"];

/** Cuộn trong từng khung để thử chữ trên kính khi chữ và nút đen đi qua phía sau. */
export function GlassSamples() {
  return (
    <VStack gap={6}>
      <Text as="p">Cuộn trong từng khung để thử độ dễ đọc.</Text>
      <Grid columns={{ minWidth: 280 }} gap={4}>
        {lenses.map(({ name, note, props }) => (
          <VStack
            key={name}
            tabIndex={0}
            role="region"
            aria-label={`Mẫu ${name.toLowerCase()}`}
            height={280}
            className="overflow-y-auto rounded-(--radius-container) bg-card p-4"
          >
            <Glass
              variant="lens"
              {...props}
              className="sticky top-0 z-10 shrink-0 rounded-(--radius-container) px-5 py-3"
            >
              <VStack>
                <Text as="p" weight="medium">
                  {name}
                </Text>
                <Text as="p">{note}</Text>
              </VStack>
            </Glass>
            {paragraphs.map((key) => (
              <VStack key={key} gap={4} className="shrink-0 pt-4">
                <Text as="p">
                  Đoạn chữ mẫu nằm phía sau kính. Khi cuộn, chữ ở mép kính bị
                  uốn cong còn chữ trên kính vẫn phải đọc được ngay.
                </Text>
                <Center
                  height={48}
                  className="rounded-(--radius-element) bg-(--color-accent)"
                >
                  <Text className="text-(--color-on-accent)">Khối đen mẫu</Text>
                </Center>
              </VStack>
            ))}
          </VStack>
        ))}
      </Grid>
      <VStack className="relative isolate rounded-(--radius-container) p-6 md:p-10">
        <SoftGradient layout="horizon" />
        <Glass
          variant="frost"
          className="max-w-md rounded-(--radius-container) p-6"
        >
          <VStack gap={2}>
            <Heading level={3}>Thẻ kính trên gradient</Heading>
            <Text as="p">Rê chuột qua thẻ để thấy ánh sáng chạy theo.</Text>
          </VStack>
        </Glass>
      </VStack>
    </VStack>
  );
}
