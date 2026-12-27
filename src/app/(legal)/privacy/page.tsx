import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/lib/legal-documents";
import { createPageMetadata } from "@/lib/site";

const { href, label, summary } = legalPages.privacy;

export const metadata = createPageMetadata({
  title: label,
  description: summary,
  path: href,
});

export default function PrivacyPage() {
  return <LegalPage id="privacy" />;
}
