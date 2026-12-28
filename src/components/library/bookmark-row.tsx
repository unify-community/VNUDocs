import { useRef } from "react";
import { flushSync } from "react-dom";
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { DocumentTypeTag } from "@/components/document-type-tag";
import { SchoolTag } from "@/components/school-tag";
import type { DocumentView } from "@/lib/data";
import { stripSamplePrefix } from "@/lib/format";

/** Một tài liệu đã lưu. Bỏ lưu xong thì dòng đó thành chỗ để hoàn tác. */
export function BookmarkRow({
  document,
  isSaved,
  onSavedChange,
}: {
  document: DocumentView;
  isSaved: boolean;
  onSavedChange: (isSaved: boolean) => void;
}) {
  const rowRef = useRef<HTMLElement>(null);
  const name = stripSamplePrefix(document.title);

  const change = (value: boolean) => {
    // Nút vừa bấm được thay bằng nút ngược lại, focus đi theo.
    flushSync(() => onSavedChange(value));
    rowRef.current?.querySelector("button")?.focus();
  };

  return (
    <article ref={rowRef} className="library-row">
      {isSaved ? (
        <div className="min-w-0">
          <DocumentTypeTag type={document.type} />
          <Heading level={2} className="document-title">
            <Link
              href={`/documents/${document.id}`}
              type="inherit"
              color="inherit"
            >
              {name}
            </Link>
          </Heading>
          <Text
            as="p"
            display="block"
            color="secondary"
            className="tagged-line"
          >
            <SchoolTag school={document.course.school} />
            {document.course.name}
          </Text>
        </div>
      ) : (
        <Text as="p" role="status" wordBreak="break-word">
          Đã bỏ lưu “{name}”.
        </Text>
      )}
      <div className="library-actions">
        <Button
          variant={isSaved ? "ghost" : "secondary"}
          size="lg"
          label={isSaved ? "Bỏ lưu" : "Hoàn tác"}
          aria-label={isSaved ? `Bỏ lưu ${name}` : `Hoàn tác bỏ lưu ${name}`}
          onClick={() => change(!isSaved)}
        />
      </div>
    </article>
  );
}
