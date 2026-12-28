import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import Image from "next/image";
import { schoolCodes, schoolNames } from "@/lib/labels";
import type { School } from "@/lib/types";
import { schoolLogos } from "./school-badge";

/** Nhãn giấy nhỏ ghi mã trường, đặt cạnh tên môn hoặc tài liệu. */
export function SchoolTag({ school }: { school: School }) {
  return (
    <span className="school-tag" title={schoolNames[school]}>
      {/* SchoolBadge là khối div, không đặt được trong dòng chữ. */}
      <Image
        src={schoolLogos[school].src}
        alt=""
        width={18}
        height={18}
        sizes="18px"
        className="size-4.5 object-contain"
      />
      <VisuallyHidden>Trường: </VisuallyHidden>
      {schoolCodes[school]}
    </span>
  );
}
