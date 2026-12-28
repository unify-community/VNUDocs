import { Fragment } from "react";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { splitEvidence } from "@/lib/evidence";
import { stripSamplePrefix } from "@/lib/format";

/**
 * Chứng cứ do người lạ gửi: mô tả và liên kết. Liên kết mở ở tab mới và luôn
 * kèm tên miền thật, để người đọc biết mình sắp tới đâu.
 */
export function EvidenceList({ items }: { items: readonly string[] }) {
  if (items.length === 0) {
    return (
      <Text as="p" display="block" color="secondary">
        Không có chứng cứ kèm theo.
      </Text>
    );
  }
  return (
    <ul className="evidence-list">
      {items.map((item, index) => (
        <li key={index}>
          {splitEvidence(stripSamplePrefix(item)).map((part, partIndex) => (
            <Fragment key={partIndex}>
              {typeof part === "string" ? (
                part
              ) : (
                <>
                  <Link
                    href={part.href}
                    type="inherit"
                    hasUnderline
                    isExternalLink
                    rel="nofollow"
                  >
                    {part.href}
                  </Link>{" "}
                  <Text type="supporting">(trang ngoài: {part.host})</Text>
                </>
              )}
            </Fragment>
          ))}
        </li>
      ))}
    </ul>
  );
}
