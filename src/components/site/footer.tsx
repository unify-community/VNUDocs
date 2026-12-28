import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { CONTACT_EMAIL } from "@/lib/legal";
import { CatSleep } from "@/components/illustrations/cats";
import { Logo } from "./logo";
import { ShelfBooks, type ShelfBook } from "./shelf-books";
import { poke } from "@/components/motion/play-props";

const legalLinks = [
  { label: "Điều khoản sử dụng", href: "/terms" },
  { label: "Chính sách bảo mật", href: "/privacy" },
  { label: "Quy tắc cộng đồng", href: "/guidelines" },
  { label: "Yêu cầu gỡ bỏ", href: "/takedown" },
];

const books: readonly ShelfBook[] = [
  ["violet", 5.75],
  ["butter", 7.375],
  ["coral", 5],
  ["sky", 6.625],
  ["lilac", 8],
];

export function Footer() {
  return (
    <footer className="site-footer">
      <div aria-hidden className="footer-shelf">
        <div data-wave="" {...poke} className="shelf-row">
          <CatSleep className="footer-cat" />
          <ShelfBooks books={books} />
        </div>
        <div className="shelf-board" />
      </div>
      <div className="home-container site-footer-row">
        <div>
          <p className="site-footer-brand">
            <Logo className="h-8" />
            VNUDocs
          </p>
          <Text as="p" display="block" className="max-w-lg">
            Dự án độc lập, phi thương mại, không phải kênh chính thức của
            ĐHQGHN.
          </Text>
          <Link
            href={`mailto:${CONTACT_EMAIL}`}
            type="inherit"
            color="inherit"
            hasUnderline
            className="site-footer-link"
          >
            {CONTACT_EMAIL}
          </Link>
        </div>
        <nav aria-label="Trang pháp lý" className="site-footer-links">
          {legalLinks.map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              type="inherit"
              color="inherit"
              hasUnderline
              className="site-footer-link"
            >
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
