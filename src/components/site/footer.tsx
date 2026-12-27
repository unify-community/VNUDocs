import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { Logo } from "./logo";

const CONTACT_EMAIL = "Sovereignos.contact@gmail.com";

const legalLinks = [
  { label: "Điều khoản sử dụng", href: "/terms" },
  { label: "Chính sách bảo mật", href: "/privacy" },
  { label: "Quy tắc cộng đồng", href: "/guidelines" },
  { label: "Yêu cầu gỡ bỏ", href: "/takedown" },
];

export function Footer() {
  return (
    <footer className="site-footer on-dark">
      <div className="home-container site-footer-row">
        <div>
          <p className="site-footer-brand">
            <Logo variant="dark" className="h-8" />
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
