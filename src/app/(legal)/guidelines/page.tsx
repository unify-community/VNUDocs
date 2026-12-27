import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/lib/legal-documents";

const { label, summary } = legalPages.guidelines;

export const metadata: Metadata = { title: label, description: summary };

export default function GuidelinesPage() {
  return <LegalPage id="guidelines" />;
}
