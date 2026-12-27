import type { Metadata, Viewport } from "next";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "./globals.css";
import { headingFont } from "./fonts";
import { Providers } from "./providers";
import { vnudocsTheme } from "@/themes/vnudocs/vnudocs";

export const metadata: Metadata = {
  title: { default: "VNUDocs", template: "%s | VNUDocs" },
  description:
    "Kho tài liệu học tập mở cho mọi người, do sinh viên Đại học Quốc gia Hà Nội (VNU) đóng góp.",
};

export const viewport: Viewport = {
  // Vẽ tràn dưới tai thỏ; phần nổi tự chừa chỗ bằng env(safe-area-inset-*).
  viewportFit: "cover",
  // Android thu nhỏ trang khi mở bàn phím, nên dvh luôn là phần nhìn thấy.
  interactiveWidget: "resizes-content",
  themeColor: String(vnudocsTheme.tokens["--color-background-body"]),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Khai báo theme ngay trên html để nền trang đúng màu từ lần vẽ đầu tiên.
    <html
      lang="vi"
      data-theme="light"
      data-astryx-theme="vnudocs"
      className={headingFont.variable}
    >
      <body className="min-h-dvh bg-body">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
