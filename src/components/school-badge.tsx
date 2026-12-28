import { Center } from "@astryxdesign/core/Center";
import Image from "next/image";
import { schoolNames } from "@/lib/labels";
import type { School } from "@/lib/types";

// Logo tròn được gần chạm viền. Logo có góc phải nhỏ hơn thì các góc mới nằm
// trọn trong vòng tròn. Chỉ đổi cỡ hiển thị, không sửa file logo.
export const schoolLogos: Record<School, { src: string; className: string }> = {
  UET: { src: "/schools/uet.png", className: "size-11/12" },
  HUS: { src: "/schools/hus.png", className: "size-10/12" },
  USSH: { src: "/schools/ussh.png", className: "size-11/12" },
  ULIS: { src: "/schools/ulis.png", className: "size-10/12" },
  UEB: { src: "/schools/ueb.png", className: "size-10/12" },
  UED: { src: "/schools/ued.png", className: "size-10/12" },
  VJU: { src: "/schools/vju.png", className: "size-11/12" },
  UMP: { src: "/schools/ump.png", className: "size-10/12" },
  UL: { src: "/schools/ul.png", className: "size-11/12" },
  HSB: { src: "/schools/hsb.png", className: "size-9/12" },
  IS: { src: "/schools/is.png", className: "size-8/12" },
  SIS: { src: "/schools/sis.png", className: "size-10/12" },
  VNU: { src: "/schools/vnu.png", className: "size-11/12" },
  OTHER: { src: "/schools/vnu.png", className: "size-11/12" },
};

export const schoolBadgeSizes = [18, 22, 28, 32, 40, 48] as const;
export type SchoolBadgeSize = (typeof schoolBadgeSizes)[number];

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
  const { src, className } = schoolLogos[school];
  return (
    <Center
      isInline
      width={size}
      height={size}
      className="shrink-0 rounded-full border border-border-strong bg-card"
    >
      <Image
        src={src}
        alt={isDecorative ? "" : schoolNames[school]}
        width={size}
        height={size}
        sizes={`${size}px`}
        className={`object-contain ${className}`}
      />
    </Center>
  );
}
