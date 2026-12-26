import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";

const CONTACT_EMAIL = "Sovereignos.contact@gmail.com";

const legalLinks = [
  { label: "Điều khoản sử dụng", href: "/terms" },
  { label: "Chính sách bảo mật", href: "/privacy" },
  { label: "Quy tắc cộng đồng", href: "/guidelines" },
  { label: "Yêu cầu gỡ bỏ", href: "/takedown" },
];

const linkClassName = "inline-flex min-h-11 items-center";

export function Footer() {
  return (
    <VStack as="footer" className="px-4 pt-6 pb-10 md:px-8">
      <VStack gap={3} className="mx-auto w-full max-w-6xl">
        <HStack
          as="nav"
          aria-label="Trang pháp lý"
          gap={6}
          wrap="wrap"
          className="gap-y-0"
        >
          {legalLinks.map(({ label, href }) => (
            <Link key={href} href={href} className={linkClassName}>
              {label}
            </Link>
          ))}
          <Link href={`mailto:${CONTACT_EMAIL}`} className={linkClassName}>
            {CONTACT_EMAIL}
          </Link>
        </HStack>
        <Text as="p" color="secondary">
          Dự án độc lập, phi thương mại, không phải kênh chính thức của ĐHQGHN.
        </Text>
      </VStack>
    </VStack>
  );
}
