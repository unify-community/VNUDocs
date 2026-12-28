import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/lib/legal-documents";
import { createPageMetadata } from "@/lib/site";

const { href, label, summary } = legalPages.guidelines;

export const metadata = createPageMetadata({
  title: label,
  description: summary,
  path: href,
});

export default function GuidelinesPage() {
  return <LegalPage id="guidelines" />;
}
