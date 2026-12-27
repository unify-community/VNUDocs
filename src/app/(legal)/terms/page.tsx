import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/lib/legal-documents";

const { label, summary } = legalPages.terms;

export const metadata: Metadata = { title: label, description: summary };

export default function TermsPage() {
  return <LegalPage id="terms" />;
}
