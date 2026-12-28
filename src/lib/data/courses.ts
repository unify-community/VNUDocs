import type { Course, Semester } from "../types";

type CourseRow = readonly [
  code: string,
  name: string,
  credits: number,
  semesters: readonly Semester[],
];

// Dữ liệu thật của UET. Không sửa tên hay mã.
const uetRows: readonly CourseRow[] = [
  ["FLF1107", "Tiếng Anh B1", 5, ["HK2", "HK4"]],
  ["PEC1008", "Kinh tế chính trị Mác – Lênin", 2, ["HK3", "HK4"]],
  ["PHI1002", "Chủ nghĩa xã hội khoa học", 2, ["HK4"]],
  ["PHI1006", "Triết học Mác – Lênin", 3, ["HK2", "HK3"]],
  ["POL1001", "Tư tưởng Hồ Chí Minh", 2, ["HK1", "HK2"]],
  ["THL1057", "Nhà nước và pháp luật đại cương", 2, ["HK2", "HK3"]],
  ["UET.AI2010", "Giới thiệu Trí tuệ nhân tạo", 3, ["HK1"]],
  ["UET.AI2011", "Cơ sở hệ thống máy tính", 3, ["HK4"]],
  ["UET.AI2012", "Cơ sở toán học của Trí tuệ nhân tạo", 3, ["HK4"]],
  ["UET.AI2013", "Phương pháp luận lập trình", 3, ["HK2"]],
  ["UET.AI2014", "Biểu diễn tri thức và tìm kiếm nâng cao", 3, ["HK3"]],
  ["UET.AI3053", "Kỹ nghệ hệ thống Trí tuệ nhân tạo", 3, ["HK4"]],
  ["UET.CE2020", "Lập trình hệ thống", 3, ["HK2"]],
  ["UET.CE2021", "Kiến trúc máy tính", 3, ["HK4"]],
  ["UET.CN2042", "Mạng máy tính", 3, ["HK4"]],
  ["UET.COM1050", "Tư duy tính toán", 5, ["HK1", "HK2"]],
  ["UET.CS1058", "Cấu trúc dữ liệu và giải thuật", 3, ["HK2", "HK3", "HK4"]],
  ["UET.CS2043", "Lập trình nâng cao", 3, ["HK2", "HK3"]],
  ["UET.CS2045", "Công nghệ phần mềm", 3, ["HK4"]],
  ["UET.CS2046", "Trí tuệ nhân tạo", 3, ["HK3", "HK4"]],
  ["UET.CS2047", "Chương trình dịch", 3, ["HK4"]],
  ["UET.CS2048", "Thuật toán nâng cao và ứng dụng", 3, ["HK4"]],
  ["UET.CS3136", "Học máy", 3, ["HK4"]],
  ["UET.CS3144", "Tính toán khoa học cho Học máy", 3, ["HK4"]],
  ["UET.DSE2049", "Lập trình xử lý dữ liệu", 3, ["HK3", "HK4"]],
  ["UET.DSE2053", "Giải thuật nền tảng cho Khoa học dữ liệu", 3, ["HK3"]],
  ["UET.DSE2055", "Giới thiệu Khoa học dữ liệu", 3, ["HK1"]],
  ["UET.DSE3155", "Khoa học thực nghiệm", 3, ["HK4"]],
  ["UET.DSE3161", "Kỹ thuật hệ thống dữ liệu", 3, ["HK4"]],
  ["UET.ECE1062", "Quá trình ngẫu nhiên", 3, ["HK4"]],
  ["UET.ECE2056", "Kỹ thuật điện", 3, ["HK2"]],
  ["UET.ECE2057", "Tín hiệu và hệ thống", 3, ["HK3", "HK4"]],
  ["UET.ECE2058", "Điện tử tương tự", 3, ["HK4"]],
  ["UET.ECE2059", "Điện tử số", 3, ["HK4"]],
  ["UET.ECE3183", "Kỹ thuật cảm biến và đo lường", 3, ["HK4"]],
  ["UET.ECE3204", "Nguyên lý kỹ thuật điện tử", 3, ["HK3"]],
  ["UET.ECE3205", "Thực tập kỹ thuật điện tử", 2, ["HK4"]],
  ["UET.ENP2209", "Nhập môn vật lý bán dẫn và linh kiện", 3, ["HK3"]],
  ["UET.IS2099", "Cơ sở dữ liệu", 3, ["HK3", "HK4"]],
  ["UET.IS2100", "Nguyên lý hệ điều hành", 3, ["HK4"]],
  ["UET.MAT1050", "Giải tích 1", 5, ["HK1"]],
  ["UET.MAT1051", "Giải tích 2", 5, ["HK2"]],
  ["UET.MAT1052", "Xác suất thống kê", 3, ["HK3", "HK4"]],
  ["UET.MAT1053", "Đại số tuyến tính cho kỹ thuật", 5, ["HK1"]],
  ["UET.MAT1057", "Toán học rời rạc", 3, ["HK2", "HK3", "HK4"]],
  ["UET.MAT1059", "Lý thuyết biểu diễn", 3, ["HK4"]],
  ["UET.MAT1060", "Hình học vi phân", 3, ["HK4"]],
  ["UET.MAT1061", "Đại số trừu tượng", 3, ["HK4"]],
  ["UET.MAT2044", "Tối ưu hóa", 3, ["HK4"]],
  ["UET.MAT2054", "Thống kê ứng dụng", 3, ["HK4"]],
  ["UET.MTE1070", "Phương pháp tính trong kỹ thuật", 3, ["HK3"]],
  ["UET.MTE1071", "MATLAB và ứng dụng", 3, ["HK3"]],
  ["UET.MTE2107", "Cơ học kỹ thuật 1", 3, ["HK3"]],
  ["UET.MTE2108", "Cơ học kỹ thuật 2", 3, ["HK4"]],
  ["UET.MTE2109", "Hình họa kỹ thuật và CAD", 3, ["HK1", "HK4"]],
  ["UET.MTE2111", "Lý thuyết điều khiển tự động", 3, ["HK4"]],
  ["UET.PHY1095", "Vật lý đại cương 1", 3, ["HK1", "HK2"]],
  ["UET.PHY1096", "Vật lý đại cương 2", 3, ["HK2", "HK3"]],
  ["UET.RBE2113", "Trải nghiệm và khám phá về Robot", 3, ["HK4"]],
  ["VNU1001", "Nhập môn công nghệ số và ứng dụng trí tuệ nhân tạo", 3, ["HK1"]],
];

const aliasesByCode: Readonly<Record<string, readonly string[]>> = {
  "UET.CS1058": ["CTDL"],
  "UET.MAT1050": ["GT1"],
  "UET.MAT1051": ["GT2"],
  "UET.CN2042": ["MMT"],
  "UET.IS2100": ["HDH"],
};

export function toCourseSlug(code: string): string {
  return code.toLowerCase().replaceAll(".", "-");
}

/** Theo src/db/shared.json. */
export const scopeByCode: Readonly<Record<string, Course["scope"]>> = {
  PHI1006: "VNU_COMMON",
  PEC1008: "VNU_COMMON",
  PHI1002: "VNU_COMMON",
  HIS1001: "VNU_COMMON",
  POL1001: "VNU_COMMON",
  VNU1001: "VNU_COMMON",
  FLF1107: "SHARED",
  THL1057: "SHARED",
};

export const courses: readonly Course[] = uetRows.map(
  ([code, name, credits, semesters]) => ({
    slug: toCourseSlug(code),
    code,
    name,
    credits,
    semesters,
    school: "UET",
    scope: scopeByCode[code] ?? "SCHOOL_SPECIFIC",
    aliases: aliasesByCode[code] ?? [],
  }),
);
