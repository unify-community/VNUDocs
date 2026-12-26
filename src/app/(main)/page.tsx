import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";

export default function HomePage() {
  return (
    <main>
      <Heading level={1}>VNUDocs</Heading>
      <Text>Tài liệu học tập: ạ ế ộ ữ ỹ đ ơ ư</Text>
      <Button label="Tải tài liệu lên" isDisabled />
    </main>
  );
}
