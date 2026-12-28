import { SiteShell } from "@/components/site/site-shell";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return <SiteShell>{children}</SiteShell>;
}
