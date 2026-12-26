import { Token, type TokenProps } from "@astryxdesign/core/Token";
import { documentTypeLabels } from "@/lib/labels";
import type { DocumentType } from "@/lib/types";

const colors: Record<DocumentType, NonNullable<TokenProps["color"]>> = {
  exam: "pink",
  slide: "blue",
  lab: "purple",
  note: "gray",
};

export function DocumentTypeTag({ type }: { type: DocumentType }) {
  return <Token label={documentTypeLabels[type]} color={colors[type]} />;
}
