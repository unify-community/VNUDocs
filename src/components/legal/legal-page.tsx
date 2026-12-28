import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import {
  legalPages,
  readLegalText,
  type LegalPageId,
} from "@/lib/legal-documents";
import type { LegalSection } from "@/lib/legal-text";
import { LegalBody, LegalValue } from "./legal-body";
import { LegalTabs } from "./legal-tabs";

const tabs = Object.values(legalPages).map(({ href, label }) => ({
  href,
  label,
}));

function Contents({ sections }: { sections: readonly LegalSection[] }) {
  return (
    <ol className="legal-contents-list">
      {sections.map(({ id, title, level }) => (
        <li key={id} data-level={level}>
          <Link href={`#${id}`} type="inherit" color="inherit">
            {title}
          </Link>
        </li>
      ))}
    </ol>
  );
}

/** Một văn bản pháp lý, dựng từ docs/legal lúc build. */
export function LegalPage({ id }: { id: LegalPageId }) {
  const { href, label, summary } = legalPages[id];
  const { version, updatedAt, effectiveAt, sections, body } = readLegalText(id);
  const facts = [
    ["Phiên bản", version],
    ["Ngày cập nhật", updatedAt],
    ["Ngày có hiệu lực", effectiveAt],
  ] as const;

  return (
    <div className="legal-page">
      <LegalTabs tabs={tabs} current={href} />
      <Heading level={1} type="display-1" className="banner-title legal-title">
        {label}
      </Heading>
      <dl className="legal-facts">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              <LegalValue>{value}</LegalValue>
            </dd>
          </div>
        ))}
      </dl>
      <aside aria-label="Tóm tắt" className="legal-summary">
        <Heading level={2} className="legal-summary-title">
          Tóm tắt
        </Heading>
        <Text as="p" display="block">
          {summary}
        </Text>
        <Text as="p" display="block" type="supporting" color="primary">
          Phần này chỉ để đọc nhanh, văn bản đầy đủ bên dưới mới có hiệu lực.
        </Text>
        {id === "takedown" && (
          <Link
            href="/takedown"
            type="inherit"
            color="inherit"
            weight="semibold"
            hasUnderline
            className="legal-action"
          >
            Gửi yêu cầu gỡ bỏ
          </Link>
        )}
      </aside>
      <div className="legal-layout">
        <nav aria-label="Mục lục" className="legal-contents">
          <Text as="p" display="block" weight="semibold">
            Mục lục
          </Text>
          <Contents sections={sections} />
        </nav>
        <article className="legal-paper">
          <LegalBody>{body}</LegalBody>
        </article>
      </div>
    </div>
  );
}
