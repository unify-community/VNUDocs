import { Button, type ButtonProps } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

const variants: {
  variant: NonNullable<ButtonProps["variant"]>;
  label: string;
}[] = [
  { variant: "primary", label: "Tải tài liệu lên" },
  { variant: "search", label: "Tìm" },
  { variant: "secondary", label: "Lưu tài liệu" },
  { variant: "ghost", label: "Để sau" },
  { variant: "destructive", label: "Xóa tài liệu" },
];

export function ButtonSamples() {
  return (
    <VStack gap={5}>
      {variants.map(({ variant, label }) => (
        <HStack key={variant} gap={3} vAlign="center" wrap="wrap">
          <Button variant={variant} label={label} />
          <Button variant={variant} label={label} isDisabled />
          <Button variant={variant} label={label} isLoading />
        </HStack>
      ))}
      <HStack gap={3} vAlign="center" wrap="wrap">
        <Button variant="primary" size="sm" label="Cỡ nhỏ" />
        <Button variant="primary" size="md" label="Cỡ vừa" />
        <Button variant="primary" size="lg" label="Cỡ lớn" />
      </HStack>
      <Text as="p" color="secondary">
        Mỗi hàng gồm trạng thái thường, bị tắt và đang xử lý. Rê chuột, nhấn giữ
        hoặc dùng phím Tab để xem các trạng thái còn lại.
      </Text>
    </VStack>
  );
}
