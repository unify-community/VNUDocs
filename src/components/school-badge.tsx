import { Center } from "@astryxdesign/core/Center";
import Image from "next/image";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";

// Logo tròn được gần chạm viền. Logo HUS có góc vuông nên phải nhỏ hơn thì các
// góc mới nằm trọn trong vòng tròn.
const logos: Record<
  Exclude<School, "OTHER">,
  { src: string; className: string }
> = {
  UET: { src: "/schools/uet.png", className: "size-11/12" },
  HUS: { src: "/schools/hus.png", className: "size-10/12" },
  USSH: { src: "/schools/ussh.png", className: "size-11/12" },
};

export type SchoolBadgeSize = 18 | 22 | 32 | 40 | 48;

export interface SchoolBadgeProps {
  school: School;
  size?: SchoolBadgeSize;
  /** Bật khi tên trường đã được đọc ở ngay bên cạnh. */
  isDecorative?: boolean;
}

export function SchoolBadge({
  school,
  size = 32,
  isDecorative = false,
}: SchoolBadgeProps) {
  const label = isDecorative ? "" : schoolLabels[school];
  return (
    <Center
      isInline
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-border-strong bg-card"
    >
      {school === "OTHER" ? (
        <VnuMark label={label} />
      ) : (
        <Image
          src={logos[school].src}
          alt={label}
          width={size}
          height={size}
          className={`object-contain ${logos[school].className}`}
        />
      )}
    </Center>
  );
}

// Dùng SVG để chữ co theo cỡ huy hiệu mà không cần cỡ chữ riêng cho từng cỡ.
function VnuMark({ label }: { label: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      className="size-full fill-current font-sans font-semibold text-primary"
      {...(label === ""
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": label })}
    >
      <text
        x="20"
        y="20"
        fontSize="15"
        textAnchor="middle"
        dominantBaseline="central"
      >
        VNU
      </text>
    </svg>
  );
}
