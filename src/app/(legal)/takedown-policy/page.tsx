import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/legal-page";
import { legalPages } from "@/lib/legal-documents";

const { label, summary } = legalPages.takedown;

export const metadata: Metadata = { title: label, description: summary };

export default function TakedownPolicyPage() {
  return <LegalPage id="takedown" />;
}
