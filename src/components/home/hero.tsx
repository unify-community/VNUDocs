import { Fragment, type CSSProperties } from "react";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import {
  CodeGlyph,
  IntegralGlyph,
  SigmaGlyph,
  TreeGlyph,
} from "@/components/illustrations/glyphs";
import { SearchForm } from "@/components/site/search-form";
import { HeroDoodles } from "./hero-doodles";
import { HeroFrame } from "./hero-frame";
import { Stage } from "./stage";

/** Từng chữ hiện lần lượt. Khoảng trắng nằm ngoài chữ nên dòng vẫn tự ngắt. */
function Words({ text, from }: { text: string; from: number }) {
  return text.split(" ").map((word, index) => (
    <Fragment key={word}>
      {index > 0 && " "}
      <span
        className="hero-word"
        style={{ "--i": from + index } as CSSProperties}
      >
        {word}
      </span>
    </Fragment>
  ));
}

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

      <HeroDoodles />

      <div className="hero-copy">
        <Heading level={1} type="display-1" className="hero-title">
          <span>
            <Words text="Tài liệu ôn thi," from={0} />
          </span>{" "}
          <span>
            <Words text="sinh viên VNU" from={4} />{" "}
            <span className="hero-mark">
              <Words text="góp cho nhau" from={7} />
              <svg
                aria-hidden
                viewBox="0 0 300 20"
                preserveAspectRatio="none"
                className="hero-stroke"
              >
                <path
                  d="M4 13C58 5 128 4 178 8S262 14 296 7"
                  pathLength={1}
                  fill="none"
                  stroke="var(--vnudocs-logo-coral)"
                  strokeWidth={8}
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </span>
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
