const pageFills = {
  default: ["var(--vnudocs-violet)", "var(--vnudocs-logo-coral)"],
  dark: ["var(--vnudocs-iris)", "var(--vnudocs-logo-coral)"],
  mono: ["currentColor", "currentColor"],
};

interface LogoProps {
  /** `dark` đặt trên nền tối, `mono` lấy màu chữ xung quanh. */
  variant?: keyof typeof pageFills;
  className?: string;
  /** Thêm hai tờ giấy lật từ trang phải sang trang trái, xem `.logo-leaf`. */
  hasLeaves?: boolean;
}

const LEFT =
  "M38 28H50A70 70 0 0 1 120 96V228H66A44 44 0 0 1 22 184V44A16 16 0 0 1 38 28Z";
const RIGHT =
  "M218 28H206A70 70 0 0 0 136 96V228H190A44 44 0 0 0 234 184V44A16 16 0 0 0 218 28Z";

/**
 * Logo VNUDocs, vẽ theo docs/design/logo/logo.svg và cắt sát mép hình. Chỉ để
 * trang trí, nơi dùng tự đặt tên cho trình đọc màn hình.
 */
export function Logo({
  variant = "default",
  className,
  hasLeaves = false,
}: LogoProps) {
  const [left, right] = pageFills[variant];
  return (
    <svg viewBox="22 28 212 200" aria-hidden="true" className={className}>
      <path d={LEFT} fill={left} />
      <path d={RIGHT} fill={right} />
      {hasLeaves && (
        <>
          <path d={RIGHT} className="logo-leaf" />
          <path d={RIGHT} className="logo-leaf" />
        </>
      )}
    </svg>
  );
}
