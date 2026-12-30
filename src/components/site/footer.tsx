import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { CONTACT_EMAIL } from "@/lib/legal";
import { CatSleep } from "@/components/illustrations/cats";
import { poke } from "@/components/motion/play-props";
import { Reveal } from "@/components/motion/reveal";
import { FeedbackButton } from "./feedback-button";
import { Logo } from "./logo";
import { ShelfBooks, type ShelfBook } from "./shelf-books";

const groups = [
  {
    title: "Khám phá",
    links: [
      { label: "Môn học", href: "/courses" },
      { label: "Tài liệu mới", href: "/new-documents" },
      { label: "Bảng xếp hạng", href: "/leaderboard" },
    ],
  },
  {
    title: "Đóng góp",
    links: [
      { label: "Tải tài liệu lên", href: "/upload" },
      { label: "Tủ tài liệu", href: "/library" },
      { label: "Quy tắc cộng đồng", href: "/guidelines" },
    ],
  },
  {
    title: "Pháp lý",
    links: [
      { label: "Điều khoản sử dụng", href: "/terms" },
      { label: "Chính sách bảo mật", href: "/privacy" },
      { label: "Yêu cầu gỡ bỏ", href: "/takedown" },
    ],
  },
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
      <Reveal className="site-footer-stage">
        <div aria-hidden className="footer-shelf">
          <div data-wave="" {...poke} className="shelf-row">
            <CatSleep className="footer-cat" />
            <ShelfBooks books={books} />
          </div>
        </div>
        <div className="site-footer-card">
          <div className="site-footer-row">
            <div className="site-footer-about">
              <p className="site-footer-brand">
                <Logo className="h-9" />
                VNUDocs
              </p>
              <Text as="p" display="block">
                Dự án độc lập, phi thương mại, không phải kênh chính thức của
                ĐHQGHN.
              </Text>
              <Text as="p" display="block">
                Tài liệu được tổng hợp từ nhiều nguồn. VNUDocs chỉ là bên đứng
                giữa, người đăng tự chịu trách nhiệm về tài liệu của mình.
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
              <FeedbackButton />
            </div>
            {groups.map(({ title, links }) => (
              <nav key={title} aria-label={title} className="site-footer-group">
                <p aria-hidden className="site-footer-title">
                  {title}
                </p>
                {links.map(({ label, href }) => (
                  <Link
                    key={href}
                    href={href}
                    type="inherit"
                    color="inherit"
                    className="site-footer-link"
                  >
                    <span className="site-footer-label">{label}</span>
                  </Link>
                ))}
              </nav>
            ))}
          </div>
        </div>
      </Reveal>
    </footer>
  );
}
