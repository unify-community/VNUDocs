import { schools } from "./labels";
import type { School } from "./types";

/** Các khoa và viện của từng trường, theo danh sách nhóm vận hành cung cấp. */
const facultiesBySchool: Partial<Record<School, readonly string[]>> = {
  UET: [
    "Khoa Công nghệ thông tin",
    "Khoa Điện tử – Viễn thông",
    "Khoa Vật lý kỹ thuật và Công nghệ nano",
    "Khoa Cơ học kỹ thuật và Tự động hóa",
    "Khoa Công nghệ nông nghiệp",
    "Khoa Công nghệ Xây dựng – Giao thông",
    "Viện Công nghệ Hàng không Vũ trụ",
  ],
  HUS: [
    "Khoa Toán – Cơ – Tin học",
    "Khoa Vật lý",
    "Khoa Hóa học",
    "Khoa Sinh học",
    "Khoa Môi trường",
    "Khoa Địa lý",
    "Khoa Địa chất",
    "Khoa Khí tượng Thủy văn và Hải dương học",
  ],
  USSH: [
    "Viện Đào tạo Báo chí và Truyền thông",
    "Khoa Du lịch học",
    "Khoa Đông phương học",
    "Khoa Khoa học Chính trị",
    "Khoa Khoa học Quản lý",
    "Khoa Lịch sử",
    "Khoa Lưu trữ học và Quản trị văn phòng",
    "Khoa Nhân học và Tôn giáo học",
    "Khoa Ngôn ngữ học",
    "Khoa Quốc tế học",
    "Khoa Tâm lý học",
    "Khoa Thông tin – Thư viện",
    "Khoa Triết học",
    "Khoa Văn học",
    "Khoa Việt Nam học và Tiếng Việt",
    "Khoa Xã hội học",
  ],
  ULIS: [
    "Khoa Ngôn ngữ và Văn hóa Anh",
    "Khoa Ngôn ngữ và Văn hóa Trung Quốc",
    "Khoa Ngôn ngữ và Văn hóa Nhật Bản",
    "Khoa Ngôn ngữ và Văn hóa Hàn Quốc",
    "Khoa Ngôn ngữ và Văn hóa Pháp",
    "Khoa Ngôn ngữ và Văn hóa Đức",
    "Khoa Ngôn ngữ và Văn hóa Nga",
    "Khoa Ngôn ngữ và Văn hóa Ả Rập",
    "Khoa Ngôn ngữ – Văn hóa Việt Nam và Đông Nam Á",
    "Khoa Giáo dục Quốc tế",
    "Khoa Tâm lý – Giáo dục Khai phóng",
  ],
  UEB: [
    "Khoa Kinh tế Chính trị",
    "Khoa Kinh tế Phát triển",
    "Khoa Kinh tế và Kinh doanh Quốc tế",
    "Khoa Quản trị Kinh doanh",
    "Khoa Tài chính – Ngân hàng",
    "Khoa Kế toán – Kiểm toán",
  ],
  UED: [
    "Khoa Sư phạm",
    "Khoa Các Khoa học Giáo dục",
    "Khoa Công nghệ Giáo dục",
    "Khoa Quản trị Chất lượng Giáo dục",
    "Khoa Giáo dục sớm và Tiểu học",
  ],
  VJU: [
    "Khoa Công nghệ và Kỹ thuật Tiên tiến (FATE)",
    "Khoa Khoa học Xã hội Liên ngành (FISS)",
  ],
  UMP: ["Khoa Y", "Khoa Dược", "Khoa Y dược học cơ sở", "Khoa Y tế công cộng"],
  UL: [
    "Khoa Lý luận, Lịch sử Nhà nước và Pháp luật",
    "Khoa Tư pháp Hình sự",
    "Khoa Luật tư",
    "Khoa Luật Quốc tế",
    "Khoa Luật Hiến pháp và Luật Hành chính",
  ],
  HSB: [
    "Khoa Quản trị",
    "Khoa Marketing và Truyền thông",
    "Khoa An ninh phi truyền thống",
  ],
  IS: [
    "Khoa Các khoa học ứng dụng",
    "Khoa Kỹ thuật và Công nghệ",
    "Khoa Kinh tế và Quản lý",
    "Khoa Tài chính và Kế toán",
    "Khoa Ngôn ngữ ứng dụng",
    "Khoa Quốc tế Pháp ngữ",
  ],
  SIS: [
    "Khoa Công nghiệp văn hóa và Di sản",
    "Khoa Nghệ thuật và Thiết kế",
    "Khoa Quản trị và Kinh tế sáng tạo",
    "Khoa Kiến trúc, Đô thị và Khoa học bền vững",
  ],
};

/** null khi trường không có danh sách: "Đơn vị khác" thì người dùng tự ghi. */
export const getFaculties = (school: School): readonly string[] | null =>
  facultiesBySchool[school] ?? null;

/** Khoa phải nằm trong danh sách của trường, nếu trường có danh sách. */
export const isFacultyOf = (school: School, faculty: string): boolean =>
  getFaculties(school)?.includes(faculty) ?? faculty.trim() !== "";

/** Các trường có danh sách khoa, dùng để kiểm tra không sót trường nào. */
export const schoolsWithFaculties = schools.filter(
  (school) => getFaculties(school) !== null,
);
