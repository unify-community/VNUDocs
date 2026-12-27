import { normalizeText } from "./search";
import type { DocumentType } from "./types";

export type CourseIllustration =
  | "ai"
  | "statistics"
  | "philosophy"
  | "language"
  | "physics"
  | "operating-system"
  | "mechanics"
  | "electronics"
  | "database"
  | "network"
  | "calculus"
  | "tree";
export type IllustrationName = CourseIllustration | DocumentType;

// So theo tên môn chứ không theo mã, để môn cùng tên ở trường khác dùng chung
// hình. Quy tắc khớp đầu tiên thắng, nên thứ tự có ý nghĩa.
const courseRules: readonly [pattern: RegExp, name: CourseIllustration][] = [
  [/\b(tri tue nhan tao|hoc may(?! tinh)|bieu dien tri thuc)\b/, "ai"],
  [/\b(xac suat|thong ke|ngau nhien)\b/, "statistics"],
  [
    /\b(triet hoc|chu nghia xa hoi|tu tuong ho chi minh|kinh te chinh tri|phap luat)\b/,
    "philosophy",
  ],
  [/\btieng anh\b/, "language"],
  [/\bvat ly dai cuong\b/, "physics"],
  [
    /\b(he dieu hanh|kien truc may tinh|he thong may tinh|lap trinh he thong)\b/,
    "operating-system",
  ],
  [/\b(co hoc|robot|dieu khien|hinh hoa)\b/, "mechanics"],
  [/\b(ky thuat dien|dien tu|tin hieu|cam bien|ban dan)\b/, "electronics"],
  [/\bco so du lieu\b/, "database"],
  [/\bmang may tinh\b/, "network"],
  [/\bgiai tich\b/, "calculus"],
  [/\b(cau truc du lieu|giai thuat|thuat toan)\b/, "tree"],
];

/** Hình theo môn nếu có hình hợp, không thì theo loại tài liệu. */
export function getDocumentIllustration(
  courseName: string,
  type: DocumentType,
): IllustrationName {
  const name = normalizeText(courseName);
  return courseRules.find(([pattern]) => pattern.test(name))?.[1] ?? type;
}
