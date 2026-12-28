"use client";

import { useEffect, useRef } from "react";
import { SchoolBadge } from "@/components/school-badge";
import type { SchoolShelf } from "@/lib/course-filters";
import { schoolCodes, schoolNames } from "@/lib/labels";
import type { School } from "@/lib/types";

const ALL = "all";

/** Ba gáy sách nhiều màu, đại diện cho mọi trường. */
function AllSchoolsIcon() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden className="school-tile-all">
      <circle cx="24" cy="24" r="24" fill="var(--vnudocs-iris-soft)" />
      <rect
        x="12"
        y="14"
        width="7"
        height="22"
        rx="2"
        fill="var(--vnudocs-violet)"
      />
      <rect
        x="20.5"
        y="11"
        width="7"
        height="25"
        rx="2"
        fill="var(--vnudocs-coral)"
      />
      <rect
        x="29"
        y="15"
        width="7"
        height="21"
        rx="2"
        fill="var(--vnudocs-butter-deep)"
        transform="rotate(-9 32 36)"
      />
    </svg>
  );
}

interface SchoolShelfPickerProps {
  shelves: SchoolShelf[];
  /** Số môn khi không lọc theo trường. */
  totalCount: number;
  value?: School;
  onChange: (school: School | undefined) => void;
}

/** Dãy huy hiệu trường: bấm một huy hiệu thì chỉ còn môn của trường đó. */
export function SchoolShelfPicker({
  shelves,
  totalCount,
  value,
  onChange,
}: SchoolShelfPickerProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const tiles = [
    { school: undefined, code: "Tất cả", courseCount: totalCount },
    ...shelves.map(({ school, courseCount }) => ({
      school,
      code: school === "VNU" ? "Môn chung" : schoolCodes[school],
      courseCount,
    })),
  ];

  // Trên điện thoại dãy này cuộn ngang, huy hiệu đang chọn có thể nằm ngoài khung.
  useEffect(() => {
    const row = rowRef.current;
    const tile = row?.querySelector<HTMLElement>("label:has(:checked)");
    if (!row || !tile) return;
    row.scrollTo({
      left: tile.offsetLeft - (row.clientWidth - tile.offsetWidth) / 2,
    });
  }, [value]);

  return (
    <fieldset className="school-shelf">
      <legend>
        {value === undefined
          ? "Chọn trường để xem môn của trường đó"
          : value === "VNU"
            ? "Môn chung cho sinh viên các trường của ĐHQGHN"
            : schoolNames[value]}
      </legend>
      <div ref={rowRef} className="school-tiles">
        {tiles.map(({ school, code, courseCount }) => (
          <label
            key={code}
            className="school-tile"
            title={school && schoolNames[school]}
          >
            <input
              type="radio"
              name="truong"
              value={school ?? ALL}
              checked={school === value}
              onChange={() => onChange(school)}
              aria-label={`${school === undefined ? "Mọi trường" : school === "VNU" ? "Môn chung ĐHQGHN" : schoolNames[school]}, ${courseCount} môn`}
            />
            {school === undefined ? (
              <AllSchoolsIcon />
            ) : (
              <SchoolBadge school={school} size={48} isDecorative />
            )}
            <span className="school-tile-code">{code}</span>
            <span className="school-tile-count">{courseCount} môn</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
