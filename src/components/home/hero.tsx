import Link from "next/link";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { DocumentIllustration } from "@/components/illustrations/document-illustration";
import {
  CodeGlyph,
  IntegralGlyph,
  TreeGlyph,
} from "@/components/illustrations/glyphs";
import { Laptop } from "@/components/illustrations/laptop";
import { SearchForm } from "@/components/site/search-form";
import { SoftGradient } from "@/components/soft-gradient";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";

const typeCards: { type: DocumentType; description: string }[] = [
  { type: "exam", description: "Đề đã được phép chia sẻ" },
  { type: "note", description: "Bài tóm tắt sinh viên tự viết" },
  { type: "slide", description: "Giảng viên cho phép đăng" },
  { type: "lab", description: "Code mẫu và bài thực hành" },
];

export function Hero() {
  return (
    <section className="hero">
      <SoftGradient layout="horizon" />
      <div aria-hidden className="hero-tiles">
        <span className="tile tile-integral">
          <IntegralGlyph />
        </span>
        <span className="tile tile-plain" />
        <span className="tile tile-tree">
          <TreeGlyph />
        </span>
        <span className="tile tile-code">
          <CodeGlyph />
        </span>
      </div>

      <div className="hero-copy">
        <Heading level={1} type="display-1">
          Tài liệu ôn thi, <br />
          sinh viên VNU góp cho nhau
        </Heading>
        <Text as="p" display="block" type="large" className="hero-lead">
          Đề thi, slide, lab và ghi chú theo từng môn. Ai cũng xem và tải được,
          không cần đăng nhập.
        </Text>
        <SearchForm />
      </div>

      <div className="stage">
        <Laptop />
        {typeCards.map(({ type, description }) => (
          <Link
            key={type}
            href={`/search?loai=${type}`}
            className={`type-card type-card-${type}`}
          >
            <span className="type-card-face">
              <DocumentIllustration name={type} />
              <span className="type-card-title">
                {documentTypeLabels[type]}
              </span>
              <span className="type-card-text">{description}</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
