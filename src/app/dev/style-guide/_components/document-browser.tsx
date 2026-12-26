"use client";

import { useState } from "react";
import { Button } from "@astryxdesign/core/Button";
import { ClickableCard } from "@astryxdesign/core/ClickableCard";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { DocumentTypeTag } from "@/components/document-type-tag";
import type { DocumentView } from "@/lib/data";
import { deletedUserLabel, documentTypeLabels } from "@/lib/labels";
import { matchesText, searchCourses } from "@/lib/search";

const VISIBLE_DOCUMENTS = 6;

const typeOptions = Object.entries(documentTypeLabels).map(
  ([value, label]) => ({ value, label }),
);

export function DocumentBrowser({ documents }: { documents: DocumentView[] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<string | null>(null);
  const [studyTerm, setStudyTerm] = useState<string | null>(null);

  const studyTerms = [
    ...new Set(documents.flatMap((document) => document.studyTerm ?? [])),
  ].toSorted();
  const matched = documents.filter(
    (document) =>
      (type === null || document.type === type) &&
      (studyTerm === null || document.studyTerm === studyTerm) &&
      (query.trim() === "" ||
        matchesText(document.title, query) ||
        searchCourses([document.course], query).length > 0),
  );
  const clearFilters = () => {
    setQuery("");
    setType(null);
    setStudyTerm(null);
  };

  return (
    <VStack gap={5}>
      <Grid columns={{ minWidth: 220, repeat: "fit" }} gap={4} align="end">
        <TextInput
          type="search"
          label="Tìm tài liệu"
          placeholder="Mã môn hoặc tên tài liệu"
          startIcon="search"
          value={query}
          onChange={setQuery}
          hasClear
          width="100%"
        />
        <Selector
          label="Loại tài liệu"
          placeholder="Tất cả các loại"
          options={typeOptions}
          value={type}
          onChange={setType}
          hasClear
          width="100%"
        />
        <Selector
          label="Kỳ học"
          placeholder="Tất cả các kỳ"
          options={studyTerms}
          value={studyTerm}
          onChange={setStudyTerm}
          hasClear
          width="100%"
        />
      </Grid>

      <Text as="p" color="secondary" role="status">
        Tìm thấy {matched.length} tài liệu mẫu
      </Text>

      {matched.length === 0 ? (
        <EmptyState
          title="Chưa có tài liệu phù hợp"
          description="Thử từ khóa khác hoặc bỏ bớt bộ lọc."
          actions={<Button label="Xóa bộ lọc" onClick={clearFilters} />}
        />
      ) : (
        <Grid columns={{ minWidth: 280 }} gap={4}>
          {matched.slice(0, VISIBLE_DOCUMENTS).map((document) => (
            <DocumentCard key={document.id} document={document} />
          ))}
        </Grid>
      )}
    </VStack>
  );
}

/** Thẻ thử, chưa có trang tài liệu nên bấm vào không chuyển trang. */
function DocumentCard({ document }: { document: DocumentView }) {
  return (
    <ClickableCard
      label={document.title}
      onClick={() => undefined}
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
