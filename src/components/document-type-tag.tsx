import { Token } from "@astryxdesign/core/Token";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";

const toneClassNames: Record<DocumentType, string> = {
  exam: "bg-(--vnudocs-coral-mid)",
  slide: "bg-(--vnudocs-sky-soft)",
  lab: "bg-(--vnudocs-plum-light) text-(--color-on-accent)",
  note: "bg-(--vnudocs-butter-soft)",
};

export function DocumentTypeTag({ type }: { type: DocumentType }) {
  return (
    <Token
      label={documentTypeLabels[type]}
      className={`shrink-0 rounded-full px-3 font-semibold ${toneClassNames[type]}`}
    />
  );
}
