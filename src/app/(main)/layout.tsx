import { SiteShell } from "@/components/site/site-shell";

export default function MainLayout({ children }: LayoutProps<"/">) {
  return <SiteShell>{children}</SiteShell>;
}
