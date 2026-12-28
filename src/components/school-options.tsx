import { SchoolBadge } from "@/components/school-badge";
import { schoolLabels, schoolNames, schools } from "@/lib/labels";

/** Các lựa chọn trường cho Selector: logo, nhãn ngắn và tên đầy đủ. */
export const schoolOptions = schools.map((school) => ({
  value: school,
  label: schoolLabels[school],
  // Selector cắt mô tả dạng chuỗi còn một dòng, phần tử thì được xuống dòng.
  description:
    schoolNames[school] === schoolLabels[school] ? undefined : (
      <>{schoolNames[school]}</>
    ),
  icon: <SchoolBadge school={school} size={22} isDecorative />,
}));
