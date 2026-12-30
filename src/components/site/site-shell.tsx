import type { ReactNode } from "react";
import { Link } from "@astryxdesign/core/Link";
import { VStack } from "@astryxdesign/core/VStack";
import { SoftGradient } from "@/components/soft-gradient";
import { PagePlay } from "@/components/motion/page-play";
import { Footer } from "./footer";
import { Navbar } from "./navbar";
import { SilkCanvas } from "./silk-canvas";
import { VisitCounter } from "./visit-counter";

const CONTENT_ID = "noi-dung";

/** Khung chung: navbar nổi, nội dung và footer. Trang tự chừa chỗ cho navbar. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <VStack className="min-h-dvh">
      <div className="site-backdrop">
        <SoftGradient layout="aurora" />
        <SilkCanvas />
      </div>
      {/* Thẻ a thường, vì Link của Next cuộn tới đích mà không chuyển focus. */}
      <Link
        as="a"
        href={`#${CONTENT_ID}`}
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-(--radius-element) focus:bg-card focus:px-4 focus:py-3"
      >
        Đến nội dung chính
      </Link>
      <Navbar />
      <VStack
        as="main"
        id={CONTENT_ID}
        tabIndex={-1}
        className="flex-1 outline-none"
      >
        {children}
      </VStack>
      <Footer />
      <PagePlay />
      <VisitCounter />
    </VStack>
  );
}
