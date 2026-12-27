import { normalizeText } from "./search";
import type { DocumentType } from "./types";

export type CourseIllustration = "database" | "network" | "calculus" | "tree";
export type IllustrationName = CourseIllustration | DocumentType;

// So theo tên môn chứ không theo mã, để môn cùng tên ở trường khác dùng chung hình.
const courseRules: readonly [pattern: RegExp, name: CourseIllustration][] = [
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
