import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import {
  CodeGlyph,
  IntegralGlyph,
  SigmaGlyph,
  TreeGlyph,
} from "@/components/illustrations/glyphs";
import { SearchForm } from "@/components/site/search-form";
import { HeroFrame } from "./hero-frame";
import { Stage } from "./stage";

export function Hero() {
  return (
    <HeroFrame>
      <div aria-hidden className="hero-tiles">
        <span className="tile tile-integral" data-depth={30} data-repel>
          <span className="tile-glyph">
            <IntegralGlyph />
          </span>
        </span>
        <span className="tile tile-plain" data-depth={52} data-repel>
          <span className="tile-glyph">
            <SigmaGlyph />
          </span>
        </span>
        <span className="tile tile-tree" data-depth={36} data-repel>
          <span className="tile-glyph">
            <TreeGlyph />
          </span>
        </span>
        <span className="tile tile-code" data-depth={58} data-repel>
          <span className="tile-glyph">
            <CodeGlyph />
          </span>
        </span>
      </div>

      <div className="hero-copy">
        <Heading level={1} type="display-1" className="hero-title">
          <span>Tài liệu ôn thi,</span> <span>sinh viên VNU góp cho nhau</span>
        </Heading>
        <Text as="p" display="block" type="large" className="hero-lead">
          Đề thi, slide, lab và ghi chú theo từng môn.{" "}
          <br className="hidden sm:block" />
          Ai cũng xem và tải được, không cần đăng nhập.
        </Text>
        <div className="hero-search w-full">
          <SearchForm />
        </div>
      </div>

      <Stage />
    </HeroFrame>
  );
}
