import { Center } from "@astryxdesign/core/Center";
import Image from "next/image";
import { schoolLabels } from "@/lib/labels";
import type { School } from "@/lib/types";

// Logo tròn được gần chạm viền. Logo HUS có góc vuông nên phải nhỏ hơn thì các
// góc mới nằm trọn trong vòng tròn.
const logos: Record<School, { src: string; className: string }> = {
  UET: { src: "/schools/uet.png", className: "size-11/12" },
  HUS: { src: "/schools/hus.png", className: "size-10/12" },
  USSH: { src: "/schools/ussh.png", className: "size-11/12" },
  OTHER: { src: "/schools/vnu.png", className: "size-11/12" },
};

export type SchoolBadgeSize = 18 | 22 | 28 | 32 | 40 | 48;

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
  const { src, className } = logos[school];
  return (
    <Center
      isInline
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-border-strong bg-card"
    >
      <Image
        src={src}
        alt={isDecorative ? "" : schoolLabels[school]}
        width={size}
        height={size}
        className={`object-contain ${className}`}
      />
    </Center>
  );
}
