import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/lib/legal-documents";
import { createPageMetadata } from "@/lib/site";

const { href, label, summary } = legalPages.terms;

export const metadata = createPageMetadata({
  title: label,
  description: summary,
  path: href,
});

export default function TermsPage() {
  return <LegalPage id="terms" />;
}
