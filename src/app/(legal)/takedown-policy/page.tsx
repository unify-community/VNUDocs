import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/lib/legal-documents";
import { createPageMetadata } from "@/lib/site";

const { href, label, summary } = legalPages.takedown;

export const metadata = createPageMetadata({
  title: label,
  description: summary,
  path: href,
});

export default function TakedownPolicyPage() {
  return <LegalPage id="takedown" />;
}
