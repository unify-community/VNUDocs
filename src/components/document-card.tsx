import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import type { DocumentView } from "@/lib/data";
import { deletedUserLabel } from "@/lib/labels";
import { DocumentTypeTag } from "./document-type-tag";

export function DocumentCard({ document }: { document: DocumentView }) {
  return (
    <ClickableCard
      label={document.title}
      href={`/documents/${document.id}`}
      padding={5}
      height="100%"
    >
      <VStack gap={3} height="100%">
        <HStack>
          <DocumentTypeTag type={document.type} />
        </HStack>
        <VStack gap={1}>
          <Heading level={3}>{document.title}</Heading>
          <Text color="secondary">{document.course.name}</Text>
          <Text color="secondary">{document.course.code}</Text>
        </VStack>
        <HStack hAlign="between" gap={3} className="mt-auto">
          <Text type="supporting" color="secondary" wordBreak="break-word">
            {document.uploaderNickname ?? deletedUserLabel}
          </Text>
          <Text type="supporting" color="secondary" className="shrink-0">
            {document.upvotes} upvote
          </Text>
        </HStack>
      </VStack>
    </ClickableCard>
  );
}
