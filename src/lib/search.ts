import type { Course } from "./types";

/** Bỏ dấu, đổi đ thành d, chuyển chữ thường, gộp ký tự ngăn cách thành dấu cách. */
export function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("đ", "d")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Chữ cái đầu của từng từ, ví dụ "Mạng máy tính" thành "mmt". */
export function getInitials(name: string): string {
  return normalizeText(name)
    .split(" ")
    .map((word) => word.charAt(0))
    .join("");
}

/** Khớp cụm từ, mỗi cụm phải bắt đầu ở đầu một từ. */
export function matchesText(text: string, query: string): boolean {
  const needle = normalizeText(query);
  return needle !== "" && ` ${normalizeText(text)}`.includes(` ${needle}`);
}

function indexCourse(course: Course) {
  const code = normalizeText(course.code).replaceAll(" ", "");
  const shortCode = normalizeText(course.code.replace(/^UET\./, "")).replaceAll(
    " ",
    "",
  );
  const aliases = course.aliases.map(normalizeText);
  const name = normalizeText(course.name);
  const initials = getInitials(course.name);

  return { code, shortCode, aliases, name, initials };
}
const indexed = new WeakMap<Course, ReturnType<typeof indexCourse>>();
function scoreCourse(
  course: Course,
  query: string,
  compactQuery: string,
  words: string[],
): number {
  let item = indexed.get(course);
  if (!item) {
    item = indexCourse(course);
    indexed.set(course, item);
  }
  const { code, shortCode, aliases, name, initials } = item;
  if (code === compactQuery || shortCode === compactQuery) return 100;
  if (aliases.includes(compactQuery)) return 90;
  if (name === query) return 80;
  if (name.startsWith(query)) return 70;
  if (name.includes(" " + query)) return 60;
  if (initials === compactQuery) return 50;
  if (code.startsWith(compactQuery) || shortCode.startsWith(compactQuery)) {
    return 40;
  }
  if (compactQuery.length >= 2 && initials.startsWith(compactQuery)) return 30;
  if (words.every((word) => name.startsWith(word) || name.includes(" " + word)))
    return 20;
  return 0;
}

/** Môn khớp nhất đứng trước, bằng nhau thì xếp theo mã môn. */
export function searchCourses(
  courses: readonly Course[],
  query: string,
): Course[] {
  const needle = normalizeText(query);
  if (needle === "") return [];

  const compact = needle.replaceAll(" ", "");
  const words = needle.split(" ");
  return courses
    .map((course) => ({
      course,
      score: scoreCourse(course, needle, compact, words),
    }))
    .filter(({ score }) => score > 0)
    .sort(
      (a, b) =>
        b.score - a.score || a.course.code.localeCompare(b.course.code, "en"),
    )
    .map(({ course }) => course);
}

/** Môn tương tự ở trường khác: trùng tên sau khi bỏ dấu và chuyển chữ thường. */
export function findSimilarCourses(
  course: Course,
  courses: readonly Course[],
): Course[] {
  const name = normalizeText(course.name);
  return courses.filter(
    (other) =>
      other.school !== course.school && normalizeText(other.name) === name,
  );
}
